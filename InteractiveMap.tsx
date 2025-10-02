
import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import type * as GeoJSON from 'geojson';
import type { StateMetric } from '../types.ts';

interface InteractiveMapProps {
    stateMetrics: StateMetric[];
    selectedState: string | null;
    onStateSelect: (stateName: string) => void;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({ stateMetrics, selectedState, onStateSelect }) => {
    const svgRef = useRef<SVGSVGElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    
    const metricsMap = useMemo(() => {
        return new Map(stateMetrics.map(m => [m.state, m]));
    }, [stateMetrics]);

    const colorScale = useMemo(() => {
        return d3.scaleLinear<string>()
            .domain([1, 100]) // Score is 0-100
            .range(['#EDE9FE', '#6D28D9']) // Light Lilac to Dark Purple
            .clamp(true);
    }, []);

    useEffect(() => {
        const svg = d3.select(svgRef.current);
        const tooltip = d3.select(tooltipRef.current);
        svg.selectAll("*").remove(); 

        const width = 600;
        const height = 400;
        
        const projection = d3.geoAlbersUsa().translate([width / 2, height / 2]).scale(800);
        const path = d3.geoPath().projection(projection);

        svg.attr('viewBox', `0 0 ${width} ${height}`);
        
        d3.json<Parameters<typeof topojson.feature>[0]>('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json').then(us => {
            if (!us) return;
            const states = topojson.feature(us, us.objects.states) as unknown as GeoJSON.FeatureCollection<GeoJSON.Geometry, { name: string }>;
            
            svg.append("g")
                .selectAll("path")
                .data(states.features)
                .join("path")
                .attr("d", path)
                .attr("class", "cursor-pointer transition-colors duration-200 outline-none")
                .attr("stroke", d => selectedState === d.properties.name ? '#1F2937' : '#FFFFFF')
                .attr("stroke-width", d => selectedState === d.properties.name ? 1.5 : 0.5)
                .attr("fill", d => {
                    const metric = metricsMap.get(d.properties.name);
                    if (metric && metric.score > 0) {
                        return colorScale(metric.score);
                    }
                    if (metric && (metric.inEffectCount + metric.enactedCount + metric.inReviewCount > 0)) {
                        return '#E5E7EB'; // Has data, but score is 0
                    }
                    return '#F3F4F6'; // No data
                })
                .on("click", (event, d) => {
                    onStateSelect(d.properties.name);
                })
                .on("mouseover", function(event, d) {
                    d3.select(this).raise().attr('stroke', '#6D28D9').attr('stroke-width', 2);
                    const metric = metricsMap.get(d.properties.name);
                    let tooltipHtml = `<div class="font-bold text-base text-brand-text">${d.properties.name}</div>`;
                    if (metric) {
                        tooltipHtml += `<div class="text-xs grid grid-cols-3 gap-x-2 mt-1">
                            <div class="text-center"><span class="font-bold block text-green-600">${metric.inEffectCount}</span><span class="text-text-muted-helper">In Effect</span></div>
                            <div class="text-center"><span class="font-bold block text-blue-600">${metric.enactedCount}</span><span class="text-text-muted-helper">Enacted</span></div>
                            <div class="text-center"><span class="font-bold block text-yellow-600">${metric.inReviewCount}</span><span class="text-text-muted-helper">In Review</span></div>
                        </div>`;
                    }
                    tooltip.style("opacity", 1).html(tooltipHtml);
                })
                .on("mousemove", function(event) {
                    tooltip
                        .style("left", (event.pageX + 10) + "px")
                        .style("top", (event.pageY - 20) + "px");
                })
                .on("mouseout", function(event, d) {
                     d3.select(this).attr('stroke', selectedState === d.properties.name ? '#1F2937' : '#FFFFFF').attr('stroke-width', selectedState === d.properties.name ? 1.5 : 0.5);
                    tooltip.style("opacity", 0);
                });
        });

    }, [metricsMap, selectedState, onStateSelect, colorScale]);

    return (
        <div className="relative">
            <svg ref={svgRef} className="w-full h-auto drop-shadow-sm"></svg>
            <div ref={tooltipRef} className="absolute bg-brand-secondary border border-card-border text-brand-text text-sm rounded-lg px-3 py-2 shadow-2xl pointer-events-none transition-opacity duration-200" style={{ opacity: 0 }}></div>
        </div>
    );
};
