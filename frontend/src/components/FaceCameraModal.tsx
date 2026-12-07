import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Image,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  X,
  Camera as CameraIcon,
  RefreshCw,
  AlertTriangle,
  Sparkles,
  Upload,
  Sun,
  UserCheck,
  ScanFace,
} from 'lucide-react-native';
import Svg, { Ellipse, Rect, Defs, Mask, Path } from 'react-native-svg';

interface FaceCameraModalProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (base64Image: string) => Promise<void>;
  title?: string;
  subtitle?: string;
}

const normalizeDataUrlToJpeg = (dataUrl: string, maxDim = 880): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve(dataUrl);
      return;
    }
    const ImgConstructor = window.Image;
    const img = new ImgConstructor();
    img.onload = () => {
      try {
        let targetW = img.width || 640;
        let targetH = img.height || 480;
        const maxSide = Math.max(targetW, targetH);
        if (maxSide > maxDim) {
          const scale = maxDim / maxSide;
          targetW = Math.round(targetW * scale);
          targetH = Math.round(targetH * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error('Could not decode selected image file.'));
    img.src = dataUrl;
  });
};

const stopStreamTracks = (stream: MediaStream | null) => {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => track.stop());
  } catch {
    // ignore cleanup errors
  }
};

export const FaceCameraModal: React.FC<FaceCameraModalProps> = ({
  visible,
  onClose,
  onCapture,
  title = 'Face Verification',
  subtitle = 'Position your face within the scanner',
}) => {
  const isWeb = Platform.OS === 'web';
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [mountError, setMountError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [webRetryCount, setWebRetryCount] = useState<number>(0);

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: windowWidth,
    height: Math.max(360, windowHeight - 88),
  });

  const nativeCameraRef = useRef<any>(null);
  const webVideoRef = useRef<HTMLVideoElement | null>(null);
  const webStreamRef = useRef<MediaStream | null>(null);

  // Subtle pulse animation for scanner ring
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.03,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [visible, pulseAnim]);

  // Reset modal state on open/close and request permission on native
  useEffect(() => {
    if (visible) {
      setErrorMessage(null);
      setMountError(null);
      setPreviewUri(null);
      setIsProcessing(false);
      setCameraReady(false);
      if (!isWeb && !permission?.granted) {
        requestPermission();
      }
    } else {
      setIsProcessing(false);
      setCameraReady(false);
      setErrorMessage(null);
      setMountError(null);
      setPreviewUri(null);
      if (isWeb) {
        stopStreamTracks(webStreamRef.current);
        webStreamRef.current = null;
      }
    }
  }, [visible, isWeb]);

  // Direct WebRTC stream lifecycle on Web (avoids expo-camera web permission track leak)
  useEffect(() => {
    if (!isWeb || !visible || previewUri) {
      return;
    }

    let cancelled = false;

    const startWebCamera = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setMountError('Camera API is unavailable in this browser context. Please upload a portrait photo instead.');
        return;
      }

      stopStreamTracks(webStreamRef.current);
      webStreamRef.current = null;
      setCameraReady(false);
      setMountError(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: facing === 'front' ? 'user' : 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        if (cancelled) {
          stopStreamTracks(stream);
          return;
        }

        webStreamRef.current = stream;
        const videoEl = webVideoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          const markReady = () => {
            if (!cancelled && videoEl.videoWidth > 0) {
              setCameraReady(true);
            }
          };
          videoEl.onloadedmetadata = markReady;
          videoEl.oncanplay = markReady;
          try {
            await videoEl.play();
            markReady();
          } catch {
            // Safari/Chrome autoplay handled by muted+playsInline
          }
        }
      } catch (err: any) {
        if (cancelled) return;
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setMountError('Camera access was blocked in your browser. Allow camera permission or upload a portrait photo.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setMountError('No webcam was detected on this device. You can upload a portrait photo instead.');
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setMountError('Your webcam is busy in another app or tab. Close the other camera app or upload a photo.');
        } else {
          setMountError(err?.message || 'Unable to access browser camera.');
        }
      }
    };

    startWebCamera();

    return () => {
      cancelled = true;
      stopStreamTracks(webStreamRef.current);
      webStreamRef.current = null;
      if (webVideoRef.current) {
        webVideoRef.current.srcObject = null;
      }
    };
  }, [isWeb, visible, facing, webRetryCount, previewUri]);

  const submitCapturedImage = async (rawPayload: string) => {
    const previewSrc = rawPayload.startsWith('data:')
      ? rawPayload
      : `data:image/jpeg;base64,${rawPayload}`;
    setPreviewUri(previewSrc);
    await onCapture(rawPayload);
    onClose();
  };

  const captureWebFrame = (): string => {
    const videoEl = webVideoRef.current;
    if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      throw new Error('Camera feed is still warming up. Wait 1 second and tap Capture again.');
    }

    const maxDim = 880;
    let w = videoEl.videoWidth;
    let h = videoEl.videoHeight;
    const maxSide = Math.max(w, h);
    if (maxSide > maxDim) {
      const scale = maxDim / maxSide;
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize capture canvas.');
    }

    if (facing === 'front') {
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(videoEl, 0, 0, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(videoEl, 0, 0, w, h);
    }

    return canvas.toDataURL('image/jpeg', 0.9);
  };

  const handleCapture = async () => {
    if (isProcessing) return;

    try {
      setIsProcessing(true);
      setErrorMessage(null);

      let payload: string | undefined;
      if (isWeb) {
        payload = captureWebFrame();
      } else {
        if (!nativeCameraRef.current) {
          throw new Error('Camera is not ready yet.');
        }
        const photo = await nativeCameraRef.current.takePictureAsync({
          quality: 0.85,
          base64: true,
          skipProcessing: false,
        });
        payload = photo?.base64 || photo?.uri;
      }

      if (!payload) {
        throw new Error('Failed to capture camera frame. Please try again.');
      }

      await submitCapturedImage(payload);
    } catch (err: any) {
      setPreviewUri(null);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Face recognition failed. Please adjust lighting and try again.';
      setErrorMessage(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleWebPhotoUpload = () => {
    if (!isWeb || typeof document === 'undefined' || isProcessing) return;

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      try {
        setIsProcessing(true);
        setErrorMessage(null);

        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read selected photo.'));
          reader.readAsDataURL(file);
        });

        const normalized = await normalizeDataUrlToJpeg(dataUrl);
        await submitCapturedImage(normalized);
      } catch (err: any) {
        setPreviewUri(null);
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          'Uploaded photo could not be verified. Please choose a clear, front-facing portrait.';
        setErrorMessage(msg);
      } finally {
        setIsProcessing(false);
      }
    };
    input.click();
  };

  const toggleFacing = () => {
    setCameraReady(false);
    setFacing((current) => (current === 'front' ? 'back' : 'front'));
  };

  const viewW = viewport.width || windowWidth;
  const viewH = viewport.height || Math.max(360, windowHeight - 88);
  const ovalRx = Math.min(viewW * 0.34, 138);
  const ovalRy = Math.min(ovalRx * 1.32, viewH * 0.28);
  const ovalCx = viewW / 2;
  const ovalCy = Math.max(ovalRy + 26, viewH * 0.38);

  const ringColor = errorMessage
    ? '#f43f5e'
    : isProcessing
    ? '#10b981'
    : cameraReady
    ? '#38bdf8'
    : '#fbbf24';

  const statusLabel = mountError
    ? 'Photo Fallback'
    : isProcessing
    ? 'Scanning...'
    : cameraReady
    ? 'Scanner Ready'
    : 'Starting Camera';

  const statusBg = mountError
    ? '#ede9fe'
    : isProcessing
    ? '#d1fae5'
    : cameraReady
    ? '#e0f2fe'
    : '#fef3c7';

  const statusTextColor = mountError
    ? '#6d28d9'
    : isProcessing
    ? '#047857'
    : cameraReady
    ? '#0284c7'
    : '#b45309';

  const showNativePermissionPrompt = !isWeb && !permission?.granted;

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
        {/* Colorful Top Gradient-Feel Ribbon */}
        <View style={{ flexDirection: 'row', height: 5 }}>
          <View style={{ flex: 1, backgroundColor: '#0284c7' }} />
          <View style={{ flex: 1, backgroundColor: '#06b6d4' }} />
          <View style={{ flex: 1, backgroundColor: '#10b981' }} />
          <View style={{ flex: 1, backgroundColor: '#8b5cf6' }} />
          <View style={{ flex: 1, backgroundColor: '#ec4899' }} />
        </View>

        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 18,
            paddingTop: Platform.OS === 'ios' ? 46 : 14,
            paddingBottom: 14,
            backgroundColor: '#ffffff',
            borderBottomWidth: 1,
            borderBottomColor: '#bae6fd',
            zIndex: 10,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 13,
                backgroundColor: '#e0f2fe',
                borderWidth: 1.5,
                borderColor: '#38bdf8',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 10,
              }}
            >
              <ScanFace size={22} color="#0284c7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#0f172a', fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
                {title}
              </Text>
              <Text style={{ color: '#64748b', fontSize: 12 }} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                backgroundColor: statusBg,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 9999,
                borderWidth: 1,
                borderColor: statusTextColor + '40',
              }}
            >
              <Text style={{ color: statusTextColor, fontSize: 11, fontWeight: '800' }}>
                {statusLabel}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              disabled={isProcessing}
              style={{
                padding: 8,
                backgroundColor: '#fef2f2',
                borderRadius: 10,
                borderWidth: 1,
                borderColor: '#fecaca',
              }}
              accessibilityLabel="Close Camera"
            >
              <X size={18} color="#dc2626" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Native Permission Needed OR Web Camera Unavailable Fallback */}
        {showNativePermissionPrompt || mountError ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#f0f9ff' }}>
            <View
              style={{
                backgroundColor: '#ffffff',
                padding: 26,
                borderRadius: 24,
                borderWidth: 1.5,
                borderColor: '#7dd3fc',
                alignItems: 'center',
                maxWidth: 440,
                width: '100%',
                shadowColor: '#0284c7',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.14,
                shadowRadius: 18,
                elevation: 4,
              }}
            >
              <View
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 24,
                  backgroundColor: mountError ? '#ede9fe' : '#fef3c7',
                  borderWidth: 2,
                  borderColor: mountError ? '#a78bfa' : '#fbbf24',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 16,
                }}
              >
                {mountError ? (
                  <Upload size={32} color="#7c3aed" />
                ) : (
                  <AlertTriangle size={34} color="#d97706" />
                )}
              </View>

              <Text style={{ color: '#0f172a', fontSize: 19, fontWeight: '800', textAlign: 'center' }}>
                {mountError ? 'Camera Access Issue' : 'Camera Permission Required'}
              </Text>
              <Text style={{ color: '#64748b', textAlign: 'center', marginTop: 8, marginBottom: 20, lineHeight: 20, fontSize: 13 }}>
                {mountError || 'Allow camera access to detect and enroll your facial biometric template securely.'}
              </Text>

              {errorMessage && (
                <View
                  style={{
                    backgroundColor: '#fef2f2',
                    borderWidth: 1,
                    borderColor: '#fda4af',
                    borderRadius: 12,
                    padding: 12,
                    marginBottom: 16,
                    width: '100%',
                  }}
                >
                  <Text style={{ color: '#be123c', fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                    {errorMessage}
                  </Text>
                </View>
              )}

              <View style={{ gap: 10, width: '100%' }}>
                {showNativePermissionPrompt && (
                  <TouchableOpacity
                    onPress={requestPermission}
                    style={{
                      backgroundColor: '#0284c7',
                      paddingVertical: 14,
                      paddingHorizontal: 24,
                      borderRadius: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <CameraIcon size={18} color="#ffffff" />
                    <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 15 }}>
                      Enable Camera Access
                    </Text>
                  </TouchableOpacity>
                )}

                {isWeb && (
                  <TouchableOpacity
                    onPress={handleWebPhotoUpload}
                    disabled={isProcessing}
                    style={{
                      backgroundColor: '#7c3aed',
                      paddingVertical: 14,
                      paddingHorizontal: 24,
                      borderRadius: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    {isProcessing ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <>
                        <Upload size={18} color="#ffffff" />
                        <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 15 }}>
                          Upload Portrait Photo
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}

                {mountError && isWeb && (
                  <TouchableOpacity
                    onPress={() => {
                      setMountError(null);
                      setErrorMessage(null);
                      setWebRetryCount((c) => c + 1);
                    }}
                    style={{
                      backgroundColor: '#e0f2fe',
                      paddingVertical: 12,
                      borderRadius: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: '#7dd3fc',
                    }}
                  >
                    <Text style={{ color: '#0284c7', fontWeight: '700', fontSize: 14 }}>
                      Retry Live Camera
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        ) : (
          <View
            style={{ flex: 1, position: 'relative', backgroundColor: '#0c4a6e', overflow: 'hidden' }}
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              if (width > 0 && height > 0) {
                setViewport({ width, height });
              }
            }}
          >
            {/* Camera Preview OR Frozen Captured Preview */}
            {previewUri ? (
              <Image source={{ uri: previewUri }} style={{ flex: 1, width: '100%', height: '100%' }} resizeMode="cover" />
            ) : isWeb ? (
              <View style={{ flex: 1, width: '100%', height: '100%' }}>
                {React.createElement('video', {
                  ref: webVideoRef,
                  autoPlay: true,
                  playsInline: true,
                  muted: true,
                  style: {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transform: facing === 'front' ? 'scaleX(-1)' : 'none',
                    display: 'block',
                  },
                })}
              </View>
            ) : (
              <CameraView
                ref={nativeCameraRef}
                facing={facing}
                style={{ flex: 1 }}
                onCameraReady={() => setCameraReady(true)}
                onMountError={(event: any) => {
                  setMountError(event?.message || 'Camera device could not start');
                }}
              />
            )}

            {/* Colorful Biometric Scanner SVG Overlay */}
            <Animated.View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                transform: [{ scale: isProcessing ? 1 : pulseAnim }],
              }}
              pointerEvents="none"
            >
              <Svg height="100%" width="100%">
                <Defs>
                  <Mask id="faceMask" x="0" y="0" height="100%" width="100%">
                    <Rect height="100%" width="100%" fill="#ffffff" />
                    <Ellipse cx={ovalCx} cy={ovalCy} rx={ovalRx} ry={ovalRy} fill="#000000" />
                  </Mask>
                </Defs>
                <Rect height="100%" width="100%" fill="rgba(12, 74, 110, 0.52)" mask="url(#faceMask)" />

                {/* Outer soft aura ring */}
                <Ellipse
                  cx={ovalCx}
                  cy={ovalCy}
                  rx={ovalRx + 8}
                  ry={ovalRy + 8}
                  stroke="#38bdf8"
                  strokeOpacity={0.5}
                  strokeWidth="2.5"
                  fill="none"
                />

                {/* Primary vibrant biometric oval ring */}
                <Ellipse
                  cx={ovalCx}
                  cy={ovalCy}
                  rx={ovalRx}
                  ry={ovalRy}
                  stroke={ringColor}
                  strokeWidth="4"
                  fill="none"
                  strokeDasharray="10 6"
                />

                {/* Multi-color corner scanner brackets */}
                <Path
                  d={`M ${ovalCx - ovalRx - 10} ${ovalCy - ovalRy + 18} L ${ovalCx - ovalRx - 10} ${ovalCy - ovalRy - 10} L ${ovalCx - ovalRx + 18} ${ovalCy - ovalRy - 10}`}
                  stroke="#22d3ee"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <Path
                  d={`M ${ovalCx + ovalRx - 18} ${ovalCy - ovalRy - 10} L ${ovalCx + ovalRx + 10} ${ovalCy - ovalRy - 10} L ${ovalCx + ovalRx + 10} ${ovalCy - ovalRy + 18}`}
                  stroke="#34d399"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <Path
                  d={`M ${ovalCx - ovalRx - 10} ${ovalCy + ovalRy - 18} L ${ovalCx - ovalRx - 10} ${ovalCy + ovalRy + 10} L ${ovalCx - ovalRx + 18} ${ovalCy + ovalRy + 10}`}
                  stroke="#a78bfa"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <Path
                  d={`M ${ovalCx + ovalRx - 18} ${ovalCy + ovalRy + 10} L ${ovalCx + ovalRx + 10} ${ovalCy + ovalRy + 10} L ${ovalCx + ovalRx + 10} ${ovalCy + ovalRy - 18}`}
                  stroke="#fbbf24"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  fill="none"
                />
              </Svg>
            </Animated.View>

            {/* Floating Processing / Error Toast */}
            {isProcessing && (
              <View
                style={{
                  position: 'absolute',
                  top: 16,
                  alignSelf: 'center',
                  backgroundColor: 'rgba(5, 150, 105, 0.96)',
                  paddingHorizontal: 18,
                  paddingVertical: 10,
                  borderRadius: 9999,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  borderWidth: 1,
                  borderColor: '#6ee7b7',
                }}
              >
                <ActivityIndicator color="#ffffff" size="small" />
                <Text style={{ color: '#ffffff', fontWeight: '800', fontSize: 13 }}>
                  Extracting 128-d Face Biometrics...
                </Text>
              </View>
            )}

            {errorMessage && !isProcessing && (
              <View
                style={{
                  position: 'absolute',
                  top: 16,
                  left: 20,
                  right: 20,
                  backgroundColor: '#fff1f2',
                  padding: 12,
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: '#f43f5e',
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <AlertTriangle size={18} color="#e11d48" style={{ marginRight: 8 }} />
                <Text style={{ color: '#9f1239', fontSize: 13, fontWeight: '700', flex: 1 }}>
                  {errorMessage}
                </Text>
              </View>
            )}

            {/* Compact Colorful Accuracy Pill Strip */}
            <View
              style={{
                position: 'absolute',
                bottom: 120,
                left: 16,
                right: 16,
                alignItems: 'center',
              }}
              pointerEvents="none"
            >
              <View
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  borderRadius: 16,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  borderWidth: 1.5,
                  borderColor: '#7dd3fc',
                  maxWidth: 480,
                  width: '100%',
                }}
              >
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9999 }}>
                    <Sun size={12} color="#d97706" style={{ marginRight: 4 }} />
                    <Text style={{ color: '#92400e', fontSize: 11, fontWeight: '700' }}>Bright Lighting</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9999 }}>
                    <ScanFace size={12} color="#0284c7" style={{ marginRight: 4 }} />
                    <Text style={{ color: '#0369a1', fontSize: 11, fontWeight: '700' }}>Center Face</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#d1fae5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9999 }}>
                    <UserCheck size={12} color="#059669" style={{ marginRight: 4 }} />
                    <Text style={{ color: '#065f46', fontSize: 11, fontWeight: '700' }}>1 Person Only</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#ede9fe', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9999 }}>
                    <Sparkles size={12} color="#7c3aed" style={{ marginRight: 4 }} />
                    <Text style={{ color: '#5b21b6', fontSize: 11, fontWeight: '700' }}>No Obstruction</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Colorful Bottom Control Dock with Labels */}
            <View
              style={{
                position: 'absolute',
                bottom: 18,
                left: 0,
                right: 0,
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 20,
                paddingHorizontal: 20,
              }}
            >
              <View style={{ alignItems: 'center' }}>
                <TouchableOpacity
                  onPress={toggleFacing}
                  disabled={isProcessing}
                  style={{
                    width: 50,
                    height: 50,
                    backgroundColor: '#ffffff',
                    borderRadius: 25,
                    borderWidth: 2,
                    borderColor: '#38bdf8',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  accessibilityLabel="Flip Camera"
                >
                  <RefreshCw size={21} color="#0284c7" />
                </TouchableOpacity>
                <Text style={{ color: '#ffffff', fontSize: 10, fontWeight: '700', marginTop: 4 }}>Flip</Text>
              </View>

              {/* Glowing Multi-Ring Shutter Button */}
              <View style={{ alignItems: 'center' }}>
                <TouchableOpacity
                  onPress={handleCapture}
                  disabled={isProcessing}
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 38,
                    backgroundColor: isProcessing ? '#059669' : '#0284c7',
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 4,
                    borderColor: '#ffffff',
                    shadowColor: '#38bdf8',
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.85,
                    shadowRadius: 16,
                    elevation: 8,
                  }}
                  accessibilityLabel="Capture Face"
                >
                  {isProcessing ? (
                    <ActivityIndicator color="#ffffff" size="large" />
                  ) : (
                    <CameraIcon size={32} color="#ffffff" />
                  )}
                </TouchableOpacity>
                <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '800', marginTop: 4 }}>
                  {isProcessing ? 'Scanning' : 'Capture'}
                </Text>
              </View>

              {isWeb ? (
                <View style={{ alignItems: 'center' }}>
                  <TouchableOpacity
                    onPress={handleWebPhotoUpload}
                    disabled={isProcessing}
                    style={{
                      width: 50,
                      height: 50,
                      backgroundColor: '#ede9fe',
                      borderRadius: 25,
                      borderWidth: 2,
                      borderColor: '#a78bfa',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Upload Portrait Photo"
                  >
                    <Upload size={21} color="#6d28d9" />
                  </TouchableOpacity>
                  <Text style={{ color: '#ffffff', fontSize: 10, fontWeight: '700', marginTop: 4 }}>Upload</Text>
                </View>
              ) : (
                <View style={{ alignItems: 'center' }}>
                  <TouchableOpacity
                    onPress={onClose}
                    disabled={isProcessing}
                    style={{
                      width: 50,
                      height: 50,
                      backgroundColor: '#fff1f2',
                      borderRadius: 25,
                      borderWidth: 2,
                      borderColor: '#fda4af',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Cancel"
                  >
                    <X size={21} color="#e11d48" />
                  </TouchableOpacity>
                  <Text style={{ color: '#ffffff', fontSize: 10, fontWeight: '700', marginTop: 4 }}>Close</Text>
                </View>
              )}
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
};
