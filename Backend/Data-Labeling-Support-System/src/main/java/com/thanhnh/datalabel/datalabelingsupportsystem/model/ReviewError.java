package com.thanhnh.datalabel.datalabelingsupportsystem.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "review_errors")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReviewError {
    @EmbeddedId
    private ReviewErrorId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("reviewId")
    @JoinColumn(name = "review_id", nullable = false)
    private Review review;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("errorTypeId")
    @JoinColumn(name = "error_type_id", nullable = false)
    private ErrorType errorType;
}
