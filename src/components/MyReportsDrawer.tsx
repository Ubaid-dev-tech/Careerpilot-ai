'use client';

import React from 'react';
import { exportReportPdf } from '@/lib/exportReportPdf';
import type {
  ATSAnalysisResult,
  JobRecommendation,
  StructuredCV,
} from '@/types/careerpilot';

export interface SavedReportRecord {
  id: string;
  user_email: string;
  cv_filename: string;
  ats_score: number;
  analysis_json: {
    profile?: StructuredCV | null;
    ats?: ATSAnalysisResult;
    jobs?: JobRecommendation[];
  };
  created_at: string;
}

interface MyReportsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  reports: SavedReportRecord[];
  loading: boolean;
  onLoadReport: (report: SavedReportRecord) => void;
}

export default function MyReportsDrawer({
  isOpen,
  onClose,
  reports,
  loading,
  onLoadReport,
}: MyReportsDrawerProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-reports-title"
    >
      <div className="w-[95vw] max-w-md h-full max-h-[100dvh] bg-white text-slate-900 border-l border-slate-200 shadow-2xl flex flex-col">
        <header className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <h2
              id="my-reports-title"
              className="font-headline text-headline-sm text-[#0F172A]"
            >
              My Saved CV Reports
            </h2>
            <p className="font-body text-body-sm text-slate-500">
              Click any past analysis to restore it in the dashboard
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close My Reports drawer"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <span className="material-symbols-outlined text-body-lg">close</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-3">
          {loading ? (
            <div className="py-12 text-center font-body text-body-md text-slate-500">
              Loading your saved reports...
            </div>
          ) : reports.length === 0 ? (
            <div className="py-12 px-4 text-center bg-[#F8FAFC] border border-slate-200 rounded-xl flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-headline-lg text-slate-400">
                folder_open
              </span>
              <p className="font-headline text-headline-sm text-[#0F172A]">
                No saved reports yet
              </p>
              <p className="font-body text-body-sm text-slate-500">
                Analyze any CV while signed in and your report will appear here
                automatically.
              </p>
            </div>
          ) : (
            reports.map((rep) => {
              const dateLabel = new Date(rep.created_at).toLocaleDateString(
                'en-PK',
                {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }
              );
              return (
                <div
                  key={rep.id}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 flex flex-col gap-3 hover:border-[#10B981] transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="material-symbols-outlined text-body-lg text-[#10B981] shrink-0">
                        description
                      </span>
                      <span className="font-mono text-mono-sm text-[#0F172A] truncate">
                        {rep.cv_filename}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-body text-label-md tabular-nums shrink-0">
                      {rep.ats_score}/100
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-body-sm text-slate-500">
                      Saved {dateLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      {rep.analysis_json?.ats && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await exportReportPdf({
                                fileName: rep.cv_filename,
                                ats: rep.analysis_json.ats!,
                                profile: rep.analysis_json.profile,
                                preferTextFallback: true,
                              });
                            } catch (err) {
                              window.alert(
                                err instanceof Error
                                  ? err.message
                                  : 'Failed to generate PDF report. Please try again.'
                              );
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#10B981] text-[#0F172A] font-body text-label-md cursor-pointer"
                          title="Download PDF Report"
                        >
                          <span className="material-symbols-outlined text-body-md text-[#10B981]">
                            download
                          </span>
                          <span>PDF</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onLoadReport(rep);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white font-body text-label-md cursor-pointer"
                      >
                        <span>Open Report</span>
                        <span className="material-symbols-outlined text-body-md">
                          arrow_forward
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
