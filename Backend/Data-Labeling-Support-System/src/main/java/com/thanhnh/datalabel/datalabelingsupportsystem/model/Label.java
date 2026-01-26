package com.thanhnh.datalabel.datalabelingsupportsystem.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "labels")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Label {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "schema_id", nullable = false)
    private LabelSchema labelSchema;

    @Column(name = "label_name", nullable = false)
    private String labelName;

    @Column(name = "color_code")
    private String colorCode;

    @Column(name = "shortcut_key")
    private String shortcutKey;
}
