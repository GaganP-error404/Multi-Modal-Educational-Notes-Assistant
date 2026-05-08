import { useEffect, useMemo, useState } from "react";
import CytoscapeComponent from "react-cytoscapejs";
import { FileText, GitFork, Network, RefreshCw, Search } from "lucide-react";
import { getGraph } from "../api.js";

function truncateLabel(label, length = 34) {
  if (!label) return "Untitled";
  return label.length > length ? `${label.slice(0, length - 1)}...` : label;
}

export default function Graph() {
  const [graph, setGraph] = useState({ nodes: [], edges: [], fallback: true });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedNode, setSelectedNode] = useState(null);

  async function loadGraph() {
    setLoading(true);
    setError("");
    try {
      setGraph(await getGraph());
    } catch (err) {
      setError("Unable to load graph data. Refresh and try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGraph();
  }, []);

  const visibleGraph = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return graph;

    const matchedIds = new Set(
      graph.nodes
        .filter((node) => node.label?.toLowerCase().includes(search) || node.type?.toLowerCase().includes(search))
        .map((node) => node.id),
    );
    const connectedEdges = graph.edges.filter((edge) => matchedIds.has(edge.source) || matchedIds.has(edge.target));
    connectedEdges.forEach((edge) => {
      matchedIds.add(edge.source);
      matchedIds.add(edge.target);
    });

    return {
      ...graph,
      nodes: graph.nodes.filter((node) => matchedIds.has(node.id)),
      edges: connectedEdges,
    };
  }, [graph, query]);

  const nodeDegree = useMemo(() => {
    return graph.edges.reduce((counts, edge) => {
      counts[edge.source] = (counts[edge.source] || 0) + 1;
      counts[edge.target] = (counts[edge.target] || 0) + 1;
      return counts;
    }, {});
  }, [graph]);

  const positionedElements = useMemo(() => {
    const documents = visibleGraph.nodes.filter((node) => node.type === "Document");
    const concepts = visibleGraph.nodes.filter((node) => node.type !== "Document");
    const rowGap = 92;
    const conceptColumns = Math.max(1, Math.ceil(Math.sqrt(concepts.length || 1)));

    const nodes = [
      ...documents.map((node, index) => ({
        data: {
          id: node.id,
          label: truncateLabel(node.label),
          fullLabel: node.label,
          type: node.type,
          degree: nodeDegree[node.id] || 0,
        },
        position: { x: 120, y: 110 + index * rowGap },
        classes: "Document",
      })),
      ...concepts.map((node, index) => ({
        data: {
          id: node.id,
          label: truncateLabel(node.label, 24),
          fullLabel: node.label,
          type: node.type,
          degree: nodeDegree[node.id] || 0,
        },
        position: {
          x: 430 + (index % conceptColumns) * 185,
          y: 90 + Math.floor(index / conceptColumns) * 128,
        },
        classes: "Concept",
      })),
    ];

    const edges = visibleGraph.edges.map((edge) => ({
      data: {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        weight: edge.weight || 1,
      },
      classes: edge.label,
    }));

    return [...nodes, ...edges];
  }, [visibleGraph, nodeDegree]);

  const graphStats = useMemo(() => {
    const documents = graph.nodes.filter((node) => node.type === "Document").length;
    const concepts = graph.nodes.filter((node) => node.type === "Concept").length;
    const topConcepts = graph.nodes
      .filter((node) => node.type === "Concept")
      .sort((a, b) => (nodeDegree[b.id] || 0) - (nodeDegree[a.id] || 0))
      .slice(0, 5);

    return { documents, concepts, relationships: graph.edges.length, topConcepts };
  }, [graph, nodeDegree]);

  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-wide text-clay">Knowledge graph</p>
          <h1 className="mt-3 text-4xl font-black leading-tight text-ink">Clear map of your notes</h1>
          <p className="mt-3 text-sm leading-7 text-ink/70">
            Documents sit on the left, concepts sit on the right, and relationship lines show how ideas from your uploads connect.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="focus-ring inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm font-bold text-white transition hover:bg-ocean"
            onClick={loadGraph}
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <span className="rounded-md border border-ink/10 bg-white px-3 py-2 text-xs font-bold uppercase tracking-wide text-ink/70">
            {graph.fallback ? "In-memory graph" : "Neo4j graph"}
          </span>
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="metric-panel">
          <FileText size={20} />
          <span>{graphStats.documents}</span>
          <p>Documents</p>
        </div>
        <div className="metric-panel">
          <Network size={20} />
          <span>{graphStats.concepts}</span>
          <p>Concepts</p>
        </div>
        <div className="metric-panel">
          <GitFork size={20} />
          <span>{graphStats.relationships}</span>
          <p>Relationships</p>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-lg border border-ink/10 bg-white p-4 shadow-soft">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" size={17} />
              <input
                className="focus-ring w-full rounded-md border border-ink/10 bg-cream px-9 py-2 text-sm text-ink"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search concept or document"
              />
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-ink/65">
              <span className="legend-dot bg-ocean">Document</span>
              <span className="legend-dot bg-mint">Concept</span>
              <span className="legend-line">Related ideas</span>
            </div>
          </div>
          {error && <p className="mb-3 rounded-md bg-clay/10 px-3 py-2 text-sm font-semibold text-clay">{error}</p>}
          <div className="h-[660px] overflow-hidden rounded-md border border-ink/10 bg-cream">
            {positionedElements.length ? (
              <CytoscapeComponent
                elements={positionedElements}
                style={{ width: "100%", height: "100%" }}
                layout={{ name: "preset", fit: true, padding: 48 }}
                stylesheet={[
                  {
                    selector: "node",
                    style: {
                      label: "data(label)",
                      "text-valign": "center",
                      "text-halign": "center",
                      color: "#ffffff",
                      "font-size": 12,
                      "font-weight": 700,
                      "text-wrap": "wrap",
                      "text-max-width": 112,
                      "overlay-opacity": 0,
                      "border-width": 2,
                      "border-color": "#102436",
                    },
                  },
                  {
                    selector: ".Document",
                    style: {
                      "background-color": "#1d5f73",
                      shape: "roundrectangle",
                      width: 150,
                      height: 58,
                    },
                  },
                  {
                    selector: ".Concept",
                    style: {
                      "background-color": "#3b9b73",
                      "border-color": "#24684e",
                      shape: "ellipse",
                      width: "mapData(degree, 1, 8, 78, 118)",
                      height: "mapData(degree, 1, 8, 78, 118)",
                    },
                  },
                  {
                    selector: "edge",
                    style: {
                      width: "mapData(weight, 0.5, 1, 1.5, 3)",
                      "line-color": "#9aa8b2",
                      "target-arrow-color": "#9aa8b2",
                      "target-arrow-shape": "triangle",
                      "curve-style": "bezier",
                      "arrow-scale": 1,
                      label: "data(label)",
                      "font-size": 9,
                      "text-background-color": "#faf7ef",
                      "text-background-opacity": 0.9,
                      "text-background-padding": 2,
                      "text-rotation": "autorotate",
                      color: "#3f4f5d",
                    },
                  },
                  {
                    selector: ".RELATED",
                    style: {
                      "line-style": "dashed",
                      "line-color": "#c08457",
                      "target-arrow-color": "#c08457",
                    },
                  },
                  {
                    selector: ":selected",
                    style: {
                      "border-width": 5,
                      "border-color": "#f2b84b",
                    },
                  },
                ]}
                cy={(cy) => {
                  cy.off("tap");
                  cy.on("tap", "node", (event) => {
                    const data = event.target.data();
                    setSelectedNode({
                      label: data.fullLabel || data.label,
                      type: data.type,
                      degree: data.degree,
                    });
                  });
                }}
                userZoomingEnabled
                userPanningEnabled
                boxSelectionEnabled={false}
                minZoom={0.25}
                maxZoom={2.2}
              />
            ) : (
              <div className="grid h-full place-items-center px-6 text-center">
                <p className="max-w-lg text-sm leading-6 text-ink/60">
                  Upload at least one file, then refresh this page to see a visual concept map.
                </p>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-lg border border-ink/10 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-ink">Most connected concepts</h2>
            <div className="mt-4 space-y-3">
              {graphStats.topConcepts.length ? (
                graphStats.topConcepts.map((concept) => (
                  <div key={concept.id} className="flex items-center justify-between gap-3 rounded-md bg-cream px-3 py-2">
                    <span className="truncate text-sm font-semibold text-ink">{concept.label}</span>
                    <span className="text-xs font-bold text-ocean">{nodeDegree[concept.id] || 0} links</span>
                  </div>
                ))
              ) : (
                <p className="text-sm leading-6 text-ink/60">Concepts will appear after your first upload.</p>
              )}
            </div>
          </div>
          <div className="rounded-lg border border-ink/10 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-ink">Selected node</h2>
            {selectedNode ? (
              <div className="mt-3 space-y-2 text-sm text-ink/70">
                <p className="font-semibold text-ink">{selectedNode.label}</p>
                <p>{selectedNode.type}</p>
                <p>{selectedNode.degree} connected relationship{selectedNode.degree === 1 ? "" : "s"}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm leading-6 text-ink/60">Click a node in the graph to inspect it.</p>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
