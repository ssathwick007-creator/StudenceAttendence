package com.example.smartattendance.face;

import com.example.smartattendance.exception.FaceRecognitionException;
import org.junit.jupiter.api.Test;

import java.awt.*;
import java.awt.image.BufferedImage;

import static org.junit.jupiter.api.Assertions.*;

class FaceEngineTest {

    private final FaceEngine faceEngine = new FaceEngine();

    @Test
    void cosineSimilarityMatchesTrueCosineRange() {
        float[] a = new float[]{1f, 0f, 0f, 0f};
        float[] b = new float[]{0f, 1f, 0f, 0f};
        float[] c = new float[]{1f, 0f, 0f, 0f};

        assertEquals(0.0, faceEngine.calculateCosineSimilarity(a, b), 1e-6);
        assertEquals(1.0, faceEngine.calculateCosineSimilarity(a, c), 1e-6);
        assertEquals(0.0, faceEngine.calculateCosineSimilarity(null, a), 1e-6);
        assertEquals(0.0, faceEngine.calculateCosineSimilarity(new float[0], new float[0]), 1e-6);
    }

    @Test
    void detectsSingleFaceAndExtractsNormalizedEmbedding() {
        BufferedImage img = new BufferedImage(240, 240, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(new Color(40, 45, 60));
        g.fillRect(0, 0, 240, 240);

        // Draw a skin-toned centered face oval with facial features for edge gradients
        g.setColor(new Color(210, 155, 125));
        g.fillOval(70, 50, 100, 130);
        g.setColor(new Color(45, 35, 30));
        g.fillOval(92, 92, 16, 10);
        g.fillOval(132, 92, 16, 10);
        g.fillRect(114, 110, 12, 24);
        g.fillRect(102, 148, 36, 8);
        g.dispose();

        FaceEngine.DetectionResult result = faceEngine.detectSingleFace(img);
        assertNotNull(result);
        assertNotNull(result.faceImage);

        float[] embedding = faceEngine.extractFaceEmbedding(result.faceImage);
        assertEquals(FaceEngine.EMBEDDING_DIMENSION, embedding.length);

        double normSq = 0.0;
        for (float v : embedding) {
            normSq += v * v;
        }
        assertEquals(1.0, Math.sqrt(normSq), 1e-4);

        String serialized = faceEngine.serializeEmbedding(embedding);
        float[] roundTripped = faceEngine.deserializeEmbedding(serialized);
        assertEquals(embedding.length, roundTripped.length);
        assertEquals(1.0, faceEngine.calculateCosineSimilarity(embedding, roundTripped), 1e-4);
    }

    @Test
    void rejectsDarkAndEmptyImages() {
        assertThrows(FaceRecognitionException.class, () -> faceEngine.decodeBase64Image(""));

        BufferedImage dark = new BufferedImage(150, 150, BufferedImage.TYPE_INT_RGB);
        FaceRecognitionException ex = assertThrows(FaceRecognitionException.class, () -> faceEngine.detectSingleFace(dark));
        assertEquals("POOR_LIGHTING_DARK", ex.getErrorCode());
    }

    @Test
    void focusesCropAroundDenseFaceCoreDespiteStrayBackgroundPixels() {
        BufferedImage img = new BufferedImage(320, 240, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(new Color(35, 45, 65));
        g.fillRect(0, 0, 320, 240);

        // Stray warm wall patches in far corners
        g.setColor(new Color(205, 150, 120));
        g.fillRect(2, 2, 10, 10);
        g.fillRect(306, 226, 10, 10);

        // Centered face oval with facial features
        g.setColor(new Color(210, 155, 125));
        g.fillOval(110, 55, 100, 130);
        g.setColor(new Color(40, 30, 25));
        g.fillOval(132, 95, 16, 10);
        g.fillOval(172, 95, 16, 10);
        g.fillRect(154, 114, 12, 24);
        g.fillRect(142, 152, 36, 8);
        g.dispose();

        FaceEngine.DetectionResult result = faceEngine.detectSingleFace(img);
        assertNotNull(result);
        assertTrue(result.boundingBox.width < 200, "Crop should focus around face core rather than corner noise");
    }
}
