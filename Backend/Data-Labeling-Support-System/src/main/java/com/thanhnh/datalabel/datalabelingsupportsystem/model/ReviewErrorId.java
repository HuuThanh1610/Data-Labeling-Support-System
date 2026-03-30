package com.thanhnh.datalabel.datalabelingsupportsystem.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class ReviewErrorId implements Serializable {
    @Column(name = "review_id")
    private Long reviewId;

    @Column(name = "error_type_id")
    private Long errorTypeId;
}
