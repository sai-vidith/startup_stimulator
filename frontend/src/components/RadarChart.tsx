"use client";

import React from "react";

interface RadarChartProps {
  skills: { [key: string]: number };
  size?: number;
}

export default function RadarChart({ skills, size = 300 }: RadarChartProps) {
  const defaultSkills = {
    "AI/ML": 3,
    "Backend": 3,
    "Frontend": 3,
    "UI/UX": 3,
    "Finance": 3,
    "Marketing": 3,
    "Public Speaking": 3,
  };

  const skillMatrix: Record<string, number> = { ...defaultSkills, ...skills };
  const keys = Object.keys(defaultSkills);
  const totalAxes = keys.length;
  
  const center = size / 2;
  const radius = (size / 2) * 0.7; // Leave margin for labels
  const levels = 5; // 5 rings for ratings 1-5

  // Helper to get coordinates
  const getCoordinates = (index: number, value: number) => {
    const angle = (Math.PI * 2 / totalAxes) * index - Math.PI / 2;
    const x = center + radius * (value / 5) * Math.cos(angle);
    const y = center + radius * (value / 5) * Math.sin(angle);
    return { x, y };
  };

  // Generate web background grid rings
  const gridRings = [];
  for (let level = 1; level <= levels; level++) {
    const points = [];
    for (let i = 0; i < totalAxes; i++) {
      const { x, y } = getCoordinates(i, level);
      points.push(`${x},${y}`);
    }
    gridRings.push(points.join(" "));
  }

  // Generate radar polygon points
  const polygonPoints = [];
  for (let i = 0; i < totalAxes; i++) {
    const rating = skillMatrix[keys[i]] || 3;
    const { x, y } = getCoordinates(i, rating);
    polygonPoints.push(`${x},${y}`);
  }
  const polygonString = polygonPoints.join(" ");

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <svg width={size} height={size} className="overflow-visible">
        {/* Background Grid Rings */}
        {gridRings.map((ring, idx) => (
          <polygon
            key={idx}
            points={ring}
            fill="none"
            stroke="rgba(0, 229, 255, 0.1)"
            strokeWidth="1"
          />
        ))}

        {/* Axis Lines */}
        {keys.map((_, i) => {
          const { x, y } = getCoordinates(i, levels);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={x}
              y2={y}
              stroke="rgba(0, 229, 255, 0.15)"
              strokeWidth="1"
            />
          );
        })}

        {/* Dynamic Skill Polygon */}
        <polygon
          points={polygonString}
          fill="rgba(0, 229, 255, 0.25)"
          stroke="#00E5FF"
          strokeWidth="2"
          className="filter drop-shadow-[0_0_4px_rgba(0,229,255,0.6)]"
        />

        {/* Coordinates Nodes */}
        {keys.map((_, i) => {
          const rating = skillMatrix[keys[i]] || 3;
          const { x, y } = getCoordinates(i, rating);
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="3.5"
              fill="#00E5FF"
              stroke="#05070D"
              strokeWidth="1"
            />
          );
        })}

        {/* Axis Labels */}
        {keys.map((label, i) => {
          const angle = (Math.PI * 2 / totalAxes) * i - Math.PI / 2;
          const labelDist = radius + 22; // Push labels slightly past rings
          const lx = center + labelDist * Math.cos(angle);
          const ly = center + labelDist * Math.sin(angle);
          
          let textAnchor = "middle";
          if (Math.cos(angle) > 0.2) textAnchor = "start";
          else if (Math.cos(angle) < -0.2) textAnchor = "end";

          return (
            <text
              key={i}
              x={lx}
              y={ly + 4}
              fill="rgba(243, 244, 246, 0.8)"
              fontSize="9.5"
              fontFamily="monospace"
              fontWeight="bold"
              textAnchor={textAnchor}
              className="tracking-tighter"
            >
              {label.toUpperCase()}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
