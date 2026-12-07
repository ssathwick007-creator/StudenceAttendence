package com.example.smartattendance.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
        name = "enrollments",
        uniqueConstraints = {
                @UniqueConstraint(name = "enroll_stu_sub_idx", columnNames = {"student_id", "subject_id"})
        },
        indexes = {
                @Index(name = "idx_enroll_org", columnList = "organization_id")
        }
)
public class Enrollment {

    @Id
    private UUID id = UUID.randomUUID();

    @Column(name = "organization_id")
    private UUID organizationId;

    @Column(name = "student_id")
    private UUID studentId;

    @Column(name = "subject_id")
    private UUID subjectId;

    @Column(name = "faculty_id")
    private UUID facultyId;

    @Column(name = "academic_term")
    private String academicTerm;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    public Enrollment() {}

    public Enrollment(UUID organizationId, UUID studentId, UUID subjectId, UUID facultyId, String academicTerm) {
        this.id = UUID.randomUUID();
        this.organizationId = organizationId;
        this.studentId = studentId;
        this.subjectId = subjectId;
        this.facultyId = facultyId;
        this.academicTerm = academicTerm;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getOrganizationId() { return organizationId; }
    public void setOrganizationId(UUID organizationId) { this.organizationId = organizationId; }

    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }

    public UUID getSubjectId() { return subjectId; }
    public void setSubjectId(UUID subjectId) { this.subjectId = subjectId; }

    public UUID getFacultyId() { return facultyId; }
    public void setFacultyId(UUID facultyId) { this.facultyId = facultyId; }

    public String getAcademicTerm() { return academicTerm; }
    public void setAcademicTerm(String academicTerm) { this.academicTerm = academicTerm; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
