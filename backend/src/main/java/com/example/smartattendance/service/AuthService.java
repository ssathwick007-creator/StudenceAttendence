package com.example.smartattendance.service;

import com.example.smartattendance.dto.AuthResponse;
import com.example.smartattendance.dto.LoginRequest;
import com.example.smartattendance.dto.RefreshTokenRequest;
import com.example.smartattendance.dto.RegisterRequest;
import com.example.smartattendance.dto.UserDto;
import com.example.smartattendance.entity.*;
import com.example.smartattendance.exception.ApiException;
import com.example.smartattendance.exception.ConflictException;
import com.example.smartattendance.exception.UnauthorizedException;
import com.example.smartattendance.repository.*;
import com.example.smartattendance.security.JwtUtils;
import com.example.smartattendance.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationMemberRepository memberRepository;
    private final AttendanceSettingsRepository settingsRepository;
    private final FacultyRepository facultyRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;
    private final AuditService auditService;

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       OrganizationRepository organizationRepository,
                       OrganizationMemberRepository memberRepository,
                       AttendanceSettingsRepository settingsRepository,
                       FacultyRepository facultyRepository,
                       StudentRepository studentRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtils jwtUtils,
                       AuditService auditService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.memberRepository = memberRepository;
        this.settingsRepository = settingsRepository;
        this.facultyRepository = facultyRepository;
        this.studentRepository = studentRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtils = jwtUtils;
        this.auditService = auditService;
    }

    public AuthResponse login(LoginRequest request, String ipAddress) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail().trim().toLowerCase(), request.getPassword())
        );

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new UnauthorizedException("User not found"));

        if (!user.isActive()) {
            throw new ApiException("User account is inactive", HttpStatus.FORBIDDEN, "ACCOUNT_INACTIVE");
        }

        String accessToken = jwtUtils.generateAccessToken(
                user.getId(),
                user.getOrganizationId(),
                user.getEmail(),
                user.getRole().name()
        );
        String refreshToken = jwtUtils.generateRefreshToken(user.getId());

        UserDto userDto = buildUserDto(user);

        auditService.log(user.getOrganizationId(), user.getId(), "LOGIN", "User", user.getId().toString(), "User logged in", ipAddress);

        return new AuthResponse(accessToken, refreshToken, userDto);
    }

    @Transactional
    public AuthResponse register(RegisterRequest request, String ipAddress) {
        String cleanEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new ConflictException("An account with this email already exists");
        }

        String orgName = (request.getOrganizationName() != null && !request.getOrganizationName().isBlank())
                ? request.getOrganizationName().trim()
                : "Default Institution";
        String baseCode = orgName.toUpperCase().replaceAll("[^A-Z0-9]", "_");
        if (baseCode.length() > 15) baseCode = baseCode.substring(0, 15);
        String orgCode = baseCode + "_" + (System.currentTimeMillis() % 10000);

        Organization org = organizationRepository.save(new Organization(orgName, orgCode, cleanEmail, null, null));
        settingsRepository.save(new AttendanceSettings(org.getId()));

        User user = userRepository.save(new User(
                org.getId(),
                cleanEmail,
                passwordEncoder.encode(request.getPassword()),
                request.getFirstName().trim(),
                request.getLastName().trim(),
                null,
                RoleType.ORGANIZATION_ADMIN
        ));
        memberRepository.save(new OrganizationMember(org.getId(), user.getId(), RoleType.ORGANIZATION_ADMIN));

        String accessToken = jwtUtils.generateAccessToken(
                user.getId(),
                user.getOrganizationId(),
                user.getEmail(),
                user.getRole().name()
        );
        String refreshToken = jwtUtils.generateRefreshToken(user.getId());

        auditService.log(org.getId(), user.getId(), "REGISTER", "User", user.getId().toString(), "Registered institution admin", ipAddress);
        return new AuthResponse(accessToken, refreshToken, buildUserDto(user));
    }

    public AuthResponse refreshToken(RefreshTokenRequest request) {
        if (!jwtUtils.validateToken(request.getRefreshToken())) {
            throw new UnauthorizedException("Invalid or expired refresh token");
        }
        if ("access".equals(jwtUtils.getTokenType(request.getRefreshToken()))) {
            throw new UnauthorizedException("Access token cannot be used as refresh token");
        }

        UUID userId = jwtUtils.getUserIdFromToken(request.getRefreshToken());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("User not found"));

        if (!user.isActive()) {
            throw new ApiException("User account is inactive", HttpStatus.FORBIDDEN, "ACCOUNT_INACTIVE");
        }

        String accessToken = jwtUtils.generateAccessToken(
                user.getId(),
                user.getOrganizationId(),
                user.getEmail(),
                user.getRole().name()
        );
        String newRefreshToken = jwtUtils.generateRefreshToken(user.getId());

        return new AuthResponse(accessToken, newRefreshToken, buildUserDto(user));
    }

    public UserDto getCurrentUserDto() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal)) {
            throw new UnauthorizedException("User is not authenticated");
        }
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new UnauthorizedException("User not found"));
        return buildUserDto(user);
    }

    public UserPrincipal getCurrentPrincipal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal)) {
            throw new UnauthorizedException("User is not authenticated");
        }
        return (UserPrincipal) auth.getPrincipal();
    }

    public UserDto buildUserDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setOrganizationId(user.getOrganizationId());
        dto.setEmail(user.getEmail());
        dto.setFirstName(user.getFirstName());
        dto.setLastName(user.getLastName());
        dto.setFullName(user.getFullName());
        dto.setPhone(user.getPhone());
        dto.setRole(user.getRole());

        if (user.getOrganizationId() != null) {
            organizationRepository.findById(user.getOrganizationId())
                    .ifPresent(org -> dto.setOrganizationName(org.getName()));
        }

        switch (user.getRole()) {
            case FACULTY -> {
                Optional<Faculty> facultyOpt = facultyRepository.findByUserId(user.getId());
                facultyOpt.ifPresent(faculty -> {
                    dto.setFacultyId(faculty.getId());
                    dto.setIdentificationNumber(faculty.getFacultyNumber());
                });
            }
            case STUDENT -> {
                Optional<Student> studentOpt = studentRepository.findByUserId(user.getId());
                studentOpt.ifPresent(student -> {
                    dto.setStudentId(student.getId());
                    dto.setIdentificationNumber(student.getStudentNumber());
                });
            }
            default -> {}
        }

        return dto;
    }
}
