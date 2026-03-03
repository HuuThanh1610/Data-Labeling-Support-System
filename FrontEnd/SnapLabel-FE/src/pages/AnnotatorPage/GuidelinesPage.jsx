import React from "react";

const guidelines = [
  {
    id: 1,
    title: "General Labeling Guidelines",
    version: "1.2",
    lastUpdated: "2026-02-20",
    content: `# General Labeling Guidelines

## Overview
This document provides complete instructions for image annotation in this project.

## Core Principles
1. **Accuracy**: Prioritize correctness over speed.
2. **Consistency**: Apply the same annotation criteria throughout the project.
3. **Clarity**: If unsure, re-check the guideline or ask the project lead.

## Quality Standards
- Images must be clear enough for reliable recognition.
- Labels must be specific and accurate.
- Multiple labels are allowed when appropriate.

## Common Mistakes to Avoid
- Do not guess when uncertain.
- Do not skip difficult cases without careful review.
- Do not label based on personal assumptions.

## When to Skip
Skip an item if:
- The image is corrupted or unreadable.
- The content is inappropriate or harmful.
- A confident decision cannot be made after checking the guideline.`,
  },
  {
    id: 2,
    title: "Animal Classification Guidelines",
    version: "2.0",
    lastUpdated: "2026-02-24",
    content: `# Animal Classification Guidelines

## Categories

### Dog
- **Description**: All wild and domesticated dog species.
- **Examples**: German Shepherd, Golden Retriever, Wolf, Fox.
- **Visual cues**: Four legs, pointed ears, tail, snout shape.

### Cat
- **Description**: All wild and domesticated cat species.
- **Examples**: House cat, Lion, Tiger, Leopard, Lynx.
- **Visual cues**: Retractable claws, whiskers, flexible spine.

### Bird
- **Description**: All bird species.
- **Examples**: Eagle, Sparrow, Parrot, Owl, Penguin.
- **Visual cues**: Wings, beak, feathers, two legs.

### Other Animals
- **Description**: Animals not covered by categories above.
- **Examples**: Elephant, Bear, Rabbit, Lizard, Fish.
- **Note**: Use this class when uncertain.

## Extra Notes
1. Read all guidance before starting.
2. Take short breaks regularly to maintain focus.
3. Re-check your selection before moving to the next image.
4. Report unclear or unusual cases.`,
  },
];

const GuidelinesPage = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Guidelines</h1>
        <p className="text-slate-500 text-sm">
          Please read the guidelines carefully before starting annotation.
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
};

export default GuidelinesPage;
