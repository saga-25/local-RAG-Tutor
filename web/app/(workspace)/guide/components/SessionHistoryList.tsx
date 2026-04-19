"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit3,
  FolderPlus,
  FileText,
  GraduationCap,
  Loader2,
  FolderTree,
  NotebookTabs,
  Trash2,
  MoveRight,
} from "lucide-react";
import { SessionSummary } from "../types";
import { useTranslation } from "react-i18next";

interface SessionHistoryListProps {
  sessions: SessionSummary[];
  loading: boolean;
  onLoadSession: (sessionId: string) => void;
  onUpdateSession: (
    sessionId: string,
    updates: { title?: string; bucket_name?: string },
  ) => Promise<void> | void;
  onRefresh?: () => void;
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
        <CheckCircle2 className="w-3 h-3" />
        {t("Completed")}
      </span>
    );
  }
  if (status === "learning") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
        <BookOpen className="w-3 h-3" />
        {t("In Progress")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
      <FileText className="w-3 h-3" />
      {t("Planned")}
    </span>
  );
}

export default function SessionHistoryList({
  sessions,
  loading,
  onLoadSession,
  onUpdateSession,
  onRefresh,
}: SessionHistoryListProps) {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<"lessons" | "groups">("groups");
  const [bucketFilter, setBucketFilter] = useState("all");
  const [collapsedBuckets, setCollapsedBuckets] = useState<Record<string, boolean>>({});
  const groupedSessions = useMemo(
    () =>
      sessions.reduce<Record<string, SessionSummary[]>>((acc, session) => {
        const bucket = session.bucket_name?.trim() || t("Unsorted");
        (acc[bucket] ||= []).push(session);
        return acc;
      }, {}),
    [sessions, t],
  );
  const bucketNames = Object.keys(groupedSessions).sort((a, b) => a.localeCompare(b));
  const bucketOptions = useMemo(
    () => [
      { value: "all", label: t("All groups") },
      ...bucketNames.map((bucket) => ({ value: bucket, label: bucket })),
    ],
    [bucketNames, t],
  );
  const visibleBucketNames =
    bucketFilter === "all" ? bucketNames : bucketNames.filter((bucket) => bucket === bucketFilter);

  const renameSession = async (session: SessionSummary, field: "title" | "bucket_name") => {
    const currentValue = field === "title" ? session.topic : session.bucket_name;
    const nextValue = window.prompt(
      field === "title" ? t("Rename lesson") : t("Rename bucket"),
      currentValue || "",
    );
    if (nextValue === null) return;
    await onUpdateSession(session.session_id, {
      [field]: nextValue.trim(),
    });
  };

  const createBucket = async () => {
    const name = window.prompt(t("Create new group"), "");
    if (name === null) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    const firstLesson =
      sessions.find((session) => !session.bucket_name?.trim()) || sessions[0];
    if (firstLesson) {
      await onUpdateSession(firstLesson.session_id, { bucket_name: trimmed });
      onRefresh?.();
    }
  };

  const deleteBucket = async (bucketName: string) => {
    if (!window.confirm(t("Delete this group and ungroup its lessons?"))) return;
    await Promise.all(
      groupedSessions[bucketName].map((session) =>
        onUpdateSession(session.session_id, { bucket_name: "" }),
      ),
    );
    setCollapsedBuckets((prev) => {
      const next = { ...prev };
      delete next[bucketName];
      return next;
    });
    onRefresh?.();
  };

  const moveSession = async (session: SessionSummary) => {
    const nextBucket = window.prompt(
      t("Move lesson to group"),
      session.bucket_name || "",
    );
    if (nextBucket === null) return;
    await onUpdateSession(session.session_id, {
      bucket_name: nextBucket.trim(),
    });
    onRefresh?.();
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 p-8">
        <Loader2 className="w-8 h-8 animate-spin mb-3" />
        <p className="text-sm">{t("Loading history...")}</p>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-300 dark:text-slate-600 p-8">
        <GraduationCap className="w-20 h-20 mb-4" />
        <h3 className="text-base font-medium text-slate-500 dark:text-slate-400 mb-1">
          {t("No learning history yet")}
        </h3>
        <p className="text-sm text-slate-400 dark:text-slate-500 text-center max-w-sm">
          {t(
            "Describe what you want to learn on the left, and your guided learning sessions will appear here.",
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {t("Learning History")}
          </h3>
          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
            {t("Browse all guided learning modules by bucket, notebook, or lesson title.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode("lessons")}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
              viewMode === "lessons"
                ? "bg-indigo-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            {t("Lessons")}
          </button>
          <button
            onClick={() => setViewMode("groups")}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
              viewMode === "groups"
                ? "bg-indigo-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            {t("Groups")}
          </button>
          <div className="min-w-40">
            <select
              value={bucketFilter}
              onChange={(e) => setBucketFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm outline-none transition focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {bucketOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <NotebookTabs className="h-4 w-4" />
            {t("Lessons")}
          </div>
          <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {sessions.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <FolderTree className="h-4 w-4" />
            {t("Groups")}
          </div>
          <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {bucketNames.length}
          </div>
        </div>
        <button
          onClick={createBucket}
          className="rounded-xl border border-dashed border-slate-300 bg-white p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700/60"
        >
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <FolderPlus className="h-4 w-4" />
            {t("New group")}
          </div>
          <div className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            {t("Create a bucket")}
          </div>
        </button>
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <BookOpen className="h-4 w-4" />
            {t("Active filter")}
          </div>
          <div className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            {bucketFilter === "all" ? t("All groups") : bucketFilter}
          </div>
        </div>
      </div>

      <div className="space-y-5">
        {viewMode === "lessons" ? (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
            {sessions.map((session) => (
              <div
                key={session.session_id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100 line-clamp-2">
                    {session.topic || t("Untitled")}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => void renameSession(session, "title")}
                      className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
                      title={t("Rename lesson")}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => void moveSession(session)}
                      className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
                      title={t("Move lesson")}
                    >
                      <MoveRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <StatusBadge status={session.status} />
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-0.5">
                    <Clock className="w-3 h-3" />
                    {new Date(session.created_at * 1000).toLocaleDateString()}
                  </span>
                </div>
                <div className="mb-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {t("Group")}: {session.bucket_name || t("Unsorted")}
                </div>
                <button
                  onClick={() => onLoadSession(session.session_id)}
                  className="w-full rounded-lg bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {t("Open lesson")}
                </button>
              </div>
            ))}
          </div>
        ) : (
          visibleBucketNames.map((bucketName) => {
            const collapsed = collapsedBuckets[bucketName] ?? false;
            return (
              <section key={bucketName} className="space-y-3">
              <button
                type="button"
                onClick={() =>
                  setCollapsedBuckets((prev) => ({ ...prev, [bucketName]: !collapsed }))
                }
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition hover:border-indigo-200 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:hover:border-indigo-700"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {bucketName}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {groupedSessions[bucketName].length} {t("lessons")}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteBucket(bucketName);
                    }}
                    className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-700"
                    title={t("Delete group")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${collapsed ? "" : "rotate-180"}`}
                  />
                </div>
              </button>

              {!collapsed && (
                <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
                  {groupedSessions[bucketName].map((session) => (
                    <div
                      key={session.session_id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onLoadSession(session.session_id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onLoadSession(session.session_id);
                        }
                      }}
                      className="text-left rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-indigo-200 transition dark:border-slate-700 dark:bg-slate-800 dark:hover:border-indigo-700 cursor-pointer"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100 line-clamp-2">
                          {session.topic || t("Untitled")}
                        </p>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void renameSession(session, "title");
                            }}
                            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
                            title={t("Rename lesson")}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void renameSession(session, "bucket_name");
                            }}
                            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
                            title={t("Rename bucket")}
                          >
                            <FolderTree className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void moveSession(session);
                            }}
                            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
                            title={t("Move lesson")}
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <StatusBadge status={session.status} />
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-0.5">
                          <Clock className="w-3 h-3" />
                          {new Date(session.created_at * 1000).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                            style={{ width: `${session.progress}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
                          {session.ready_count}/{session.total_points}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
