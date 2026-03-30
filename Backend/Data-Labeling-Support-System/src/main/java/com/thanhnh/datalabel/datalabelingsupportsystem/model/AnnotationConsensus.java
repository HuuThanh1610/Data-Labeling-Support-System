package com.thanhnh.datalabel.datalabelingsupportsystem.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.Map;

@Entity
@Table(name = "annotation_consensus")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AnnotationConsensus {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "data_item_id", nullable = false)
    private DataItem dataItem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "annotator_task_id", nullable = false)
    private AnnotatorTask annotatorTask;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "final_result", columnDefinition = "jsonb")
    private Map<String, Object> finalResult;

    @Column(name = "approve_rate")
    private Float approveRate;

    @Column(name = "is_accepted")
    private Boolean isAccepted;

    @Column(name = "decided_at")
    private LocalDateTime decidedAt;
}
