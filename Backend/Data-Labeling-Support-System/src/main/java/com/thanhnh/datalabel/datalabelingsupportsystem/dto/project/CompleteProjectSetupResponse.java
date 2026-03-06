package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.GuidelineResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.LabelResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.LabelSchemaResponse;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CompleteProjectSetupResponse {
    private ProjectResponse project;
    private DatasetResponse dataset;
    private List<DatasetResponse> datasets;
    private LabelSchemaResponse labelSchema;
    private List<LabelResponse> labels;
    private List<GuidelineResponse> guidelines;
    private String message;
}
