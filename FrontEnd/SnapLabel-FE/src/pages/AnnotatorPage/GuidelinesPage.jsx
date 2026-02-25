import React from "react";

const guidelines = [
  {
    id: 1,
    title: "General Annotation Guidelines",
    version: "1.2",
    lastUpdated: "2026-02-20",
    content: `# General Annotation Guidelines

## Overview
This document provides comprehensive guidelines for annotating images in the project.

## Basic Principles
1. **Accuracy**: Always prioritize accuracy over speed
2. **Consistency**: Use the same labeling criteria throughout the project
3. **Clarity**: If unsure, refer to these guidelines or ask for clarification

## Quality Standards
- Images must be clearly visible and identifiable
- Labels should be precise and specific
- Multiple labels can be applied when appropriate

## Common Mistakes to Avoid
- Don't guess if you're uncertain
- Don't skip difficult cases without proper consideration
- Don't apply labels based on assumptions

## When to Skip
Skip an item if:
- The image is corrupted or unreadable
- The content is inappropriate or harmful
- You cannot make a confident decision despite following guidelines`,
  },
  {
    id: 2,
    title: "Animal Classification Guide",
    version: "2.0",
    lastUpdated: "2026-02-24",
    content: `# Animal Classification Guide

## Categories

### Dogs
- **Description**: All domestic and wild canines
- **Examples**: German Shepherd, Golden Retriever, Wolf, Fox
- **Key Features**: Four legs, pointed ears, tail, snout shape

### Cats
- **Description**: All felines, domestic and wild
- **Examples**: House cat, Lion, Tiger, Leopard, Lynx
- **Key Features**: Retractable claws, whiskers, flexible spine

### Birds
- **Description**: All avian species
- **Examples**: Eagle, Sparrow, Parrot, Owl, Penguin
- **Key Features**: Wings, beak, feathers, two legs

### Other Animals
- **Description**: Any animal not in the above categories
- **Examples**: Elephant, Bear, Rabbit, Lizard, Fish
- **Note**: When in doubt, use this category

## Best Practices
1. Read all guidelines thoroughly before starting
2. Take regular breaks to maintain focus
3. Double-check selections before proceeding
4. Report systematic issues or unclear examples`,
  },
];

const GuidelinesPage = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Guidelines</h1>
        <p className="text-slate-500 text-sm">
          Vui long doc ky huong dan truoc khi bat dau gan nhan.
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
