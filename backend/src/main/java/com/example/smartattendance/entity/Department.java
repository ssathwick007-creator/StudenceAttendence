package com.example.smartattendance.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
        name = "departments",
        uniqueConstraints = {
                @UniqueConstraint(name = "dept_org_code_idx", columnNames = {"organization_id", "code"})
        },
        indexes = {
                @Index(name = "idx_dept_org", columnList = "organization_id")
        }
)
public class Department {

    @Id
    private UUID id = UUID.randomUUID();

    @Column(name = "organization_id")
    private UUID organizationId;

    private String name;
    private String code;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at")
    private Instant updatedAt = Instant.now();

    public Department() {}

    public Department(UUID organizationId, String name, String code) {
        this.id = UUID.randomUUID();
        this.organizationId = organizationId;
        this.name = name;
        this.code = code;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getOrganizationId() { return organizationId; }
    public void setOrganizationId(UUID organizationId) { this.organizationId = organizationId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
