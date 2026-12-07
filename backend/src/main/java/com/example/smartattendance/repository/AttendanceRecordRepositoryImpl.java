package com.example.smartattendance.repository;

import com.example.smartattendance.entity.AttendanceRecord;
import com.example.smartattendance.entity.AttendanceStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class AttendanceRecordRepositoryImpl implements AttendanceRecordRepositoryCustom {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public List<AttendanceRecord> searchRecords(
            UUID orgId,
            UUID studentId,
            UUID facultyId,
            UUID subjectId,
            AttendanceStatus status,
            LocalDate startDate,
            LocalDate endDate) {

        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<AttendanceRecord> cq = cb.createQuery(AttendanceRecord.class);
        Root<AttendanceRecord> root = cq.from(AttendanceRecord.class);

        List<Predicate> predicates = new ArrayList<>();
        predicates.add(cb.equal(root.get("organizationId"), orgId));
        if (studentId != null) predicates.add(cb.equal(root.get("studentId"), studentId));
        if (facultyId != null) predicates.add(cb.equal(root.get("facultyId"), facultyId));
        if (subjectId != null) predicates.add(cb.equal(root.get("subjectId"), subjectId));
        if (status != null) predicates.add(cb.equal(root.get("status"), status));
        if (startDate != null) predicates.add(cb.greaterThanOrEqualTo(root.get("attendanceDate"), startDate));
        if (endDate != null) predicates.add(cb.lessThanOrEqualTo(root.get("attendanceDate"), endDate));

        cq.where(predicates.toArray(new Predicate[0]));
        cq.orderBy(cb.desc(root.get("attendanceDate")), cb.desc(root.get("checkInTime")));
        return entityManager.createQuery(cq).getResultList();
    }
}
