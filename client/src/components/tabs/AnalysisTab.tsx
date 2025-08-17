import { useMemo, useState } from "react";
import { Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type AnalysisData = {
  strengths: string[];
  gaps: string[];
  missing_keywords: string[];
};

export default function AnalysisTab({ data }: { data: AnalysisData }) {
  const [q, setQ] = useState("");

  const filt = (arr: string[]) =>
    arr.filter(x => typeof x === 'string' && x.toLowerCase().includes(q.toLowerCase()));

  const strengths = useMemo(() => filt(data.strengths || []), [data, q]);
  const gaps = useMemo(() => filt(data.gaps || []), [data, q]);
  const missing = useMemo(() => filt(data.missing_keywords || []), [data, q]);

  const copyAll = async () => {
    if (missing.length > 0) {
      await navigator.clipboard.writeText(missing.join(", "));
    }
  };

  const exportCsv = () => {
    const rows = [
      ["Type", "Item"],
      ...(data.strengths || []).map(s => ["Strength", s]),
      ...(data.gaps || []).map(g => ["Gap", g]),
      ...(data.missing_keywords || []).map(k => ["MissingKeyword", k]),
    ];
    const csv = rows.map(r => r.map(v => `"${v.replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; 
    a.download = "analysis.csv"; 
    a.click();
    URL.revokeObjectURL(url);
  };

  const Chip = ({ t, color }: {t: string, color: "green" | "amber" | "purple"}) => {
    const colorMap = {
      green: "bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800",
      amber: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800",
      purple: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800",
    };
    return (
      <span className={`px-2 py-1 rounded-full border text-sm ${colorMap[color]}`} data-testid={`chip-${color}-${typeof t === 'string' ? t.toLowerCase().replace(/\s+/g, '-') : 'unknown'}`}>
        {t}
      </span>
    );
  };

  return (
    <div className="space-y-4" data-testid="analysis-tab">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <Input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Filter (e.g., 'quantify' or 'SQL')"
            className="w-72"
            data-testid="input-filter"
          />
          <Button onClick={exportCsv} variant="outline" size="sm" data-testid="button-export-csv">
            <Download className="w-4 h-4 mr-1" />
            Export CSV
          </Button>
        </div>
        <div className="text-sm text-gray-500 dark:text-gray-400 flex gap-4">
          <span data-testid="count-strengths">Strengths: <b>{strengths.length}</b></span>
          <span data-testid="count-gaps">Gaps: <b>{gaps.length}</b></span>
          <span data-testid="count-missing">Missing: <b>{missing.length}</b></span>
        </div>
      </div>

      {/* 3 Columns */}
      <div className="grid md:grid-cols-3 gap-4">
        <section className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm">
          <h4 className="font-semibold mb-2 text-gray-900 dark:text-gray-100" data-testid="heading-strengths">Strengths</h4>
          {strengths.length ? (
            <div className="flex flex-wrap gap-2" data-testid="strengths-list">
              {strengths.map((s, i) => <Chip key={i} t={s} color="green"/>)}
            </div>
          ) : <Empty msg="No strengths match your filter." testId="empty-strengths"/>}
        </section>

        <section className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm">
          <h4 className="font-semibold mb-2 text-gray-900 dark:text-gray-100" data-testid="heading-gaps">Gaps</h4>
          {gaps.length ? (
            <div className="flex flex-wrap gap-2" data-testid="gaps-list">
              {gaps.map((g, i) => <Chip key={i} t={g} color="amber"/>)}
            </div>
          ) : <Empty msg="No gaps match your filter." testId="empty-gaps"/>}
        </section>

        <section className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold text-gray-900 dark:text-gray-100" data-testid="heading-missing-keywords">Missing Keywords</h4>
            <Button 
              onClick={copyAll} 
              variant="outline" 
              size="sm" 
              disabled={missing.length === 0}
              data-testid="button-copy-all"
            >
              <Copy className="w-4 h-4 mr-1" />
              Copy All
            </Button>
          </div>
          {missing.length ? (
            <div className="flex flex-wrap gap-2" data-testid="missing-keywords-list">
              {missing.map((k, i) => <Chip key={i} t={k} color="purple"/>)}
            </div>
          ) : <Empty msg="No missing keywords (nice!)." testId="empty-missing-keywords"/>}
        </section>
      </div>
    </div>
  );
}

function Empty({ msg, testId }: { msg: string; testId: string }) {
  return (
    <div className="text-sm text-gray-500 dark:text-gray-400" data-testid={testId}>
      {msg}
    </div>
  );
}