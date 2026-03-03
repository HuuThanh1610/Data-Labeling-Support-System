import React from "react";

const guidelines = [
  {
    id: 1,
    title: "General Review Rules",
    version: "1.0",
    lastUpdated: "2026-02-20",
    content: `# General Review Rules

## Objective
Ensure annotation quality before data is used for model training.

## Core Principles
1. **Objectivity**: Evaluate based on guidelines, not personal preference.
2. **Consistency**: Apply the same standards to all annotations.
3. **Clarity**: If rejecting, provide specific feedback for annotators.

## When to Approve
- Labels match the project guideline.
- Bounding boxes correctly cover the target object.
- Accuracy meets quality requirements.
- Important objects are not missed.

## When to Reject
- Labels are incorrect or unsuitable.
- Bounding boxes are significantly misaligned or mis-sized.
- Important annotation is missing.
- Annotation is placed on the wrong region.

## Notes
- Review the full image before making a decision.
- For difficult cases, prefer reject with clear explanation.
- Avoid subjective rejection reasons.`,
  },
  {
    id: 2,
    title: "Bounding Box Review Standards",
    version: "1.1",
    lastUpdated: "2026-02-24",
    content: `# Bounding Box Review Standards

## Required Precision
- The box must cover the full object, including partially occluded regions.
- Maximum allowed padding: 10px per side.
- Do not accept boxes that cut off major object parts.

## Common Errors

### Critical Errors (Reject)
- Box does not cover the primary object.
- Completely wrong label.
- Missing important object (> 50px in image).

### Minor Errors (May Approve)
- Slightly oversized box (10-20px margin).
- Missing tiny object (< 20px).

## Special Cases
- Object >80% occluded: may be skipped.
- Multiple same-type objects: all should be annotated.
- Object on image edge: edge-clipped boxes are acceptable.`,
  },
  {
    id: 3,
    title: "Classification Review Standards",
    version: "1.0",
    lastUpdated: "2026-02-22",
    content: `# Classification Review Standards

## Principles
- Label must reflect the main content of the image.
- Multi-label is valid only if all selected labels are appropriate.

## Accuracy Checklist
1. Confirm labels are accurate and complete.
2. For multi-object images, ensure all important objects are labeled.
3. Avoid using "Other" when a more specific label is possible.

## Examples
- Image with both dog and cat: should include both labels.
- Unclear blurry image: "Unclear" can be acceptable.
- Secondary objects: labeling only primary object may be enough depending on guideline.`,
  },
];

function ReviewerGuidelinesPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Guidelines</h1>
        <p className="text-slate-500 text-sm">
          Review standards for annotation tasks. Please read carefully before
          starting.
        </p>
      </div>

      {guidelines.map((g) => (
        <div
          key={g.id}
          className="bg-white rounded-xl shadow-sm border border-slate-100"
        >
          <div className="p-6 border-b border-slate-100 flex items-start justify-between">
            <h2 className="text-lg font-semibold text-slate-800">{g.title}</h2>
            <span className="text-xs text-slate-400 whitespace-nowrap ml-4 mt-1">
              v{g.version} - {g.lastUpdated}
            </span>
          </div>
          <div className="p-6">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
              {g.content}
            </pre>
          </div>
        </div>
      ))}
    </div>
  );
}

export default ReviewerGuidelinesPage;
