package com.example.smartattendance.repository;

import com.example.smartattendance.entity.AttendanceRecord;
import com.example.smartattendance.entity.AttendanceStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface AttendanceRecordRepositoryCustom {
    List<AttendanceRecord> searchRecords(
            UUID orgId,
            UUID studentId,
            UUID facultyId,
            UUID subjectId,
            AttendanceStatus status,
            LocalDate startDate,
            LocalDate endDate);
}
