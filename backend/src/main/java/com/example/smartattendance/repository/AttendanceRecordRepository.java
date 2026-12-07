package com.example.smartattendance.repository;

import com.example.smartattendance.entity.AttendanceRecord;
import com.example.smartattendance.entity.AttendanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, UUID>, AttendanceRecordRepositoryCustom {
    List<AttendanceRecord> findByOrganizationId(UUID organizationId);
    List<AttendanceRecord> findByAttendanceSessionId(UUID attendanceSessionId);
    Optional<AttendanceRecord> findByAttendanceSessionIdAndStudentId(UUID attendanceSessionId, UUID studentId);
    boolean existsByAttendanceSessionIdAndStudentId(UUID attendanceSessionId, UUID studentId);
    List<AttendanceRecord> findByStudentId(UUID studentId);
    List<AttendanceRecord> findByOrganizationIdAndStudentId(UUID organizationId, UUID studentId);
    List<AttendanceRecord> findByOrganizationIdAndSubjectId(UUID organizationId, UUID subjectId);
    List<AttendanceRecord> findByOrganizationIdAndFacultyId(UUID organizationId, UUID facultyId);
    List<AttendanceRecord> findByOrganizationIdAndAttendanceDate(UUID organizationId, LocalDate attendanceDate);

    long countByOrganizationIdAndAttendanceDateAndStatus(UUID organizationId, LocalDate date, AttendanceStatus status);
    long countByStudentId(UUID studentId);
    long countByStudentIdAndStatus(UUID studentId, AttendanceStatus status);
}
