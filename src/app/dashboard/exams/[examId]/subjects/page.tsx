"use client";
import { useEffect, useState } from "react";
import { getData } from "../../../../../services/apiClient";
import { ENDPOINTS } from "../../../../../constants/apiEndpoints";
import { dashboardService } from "../../../../../services/dashboardService";
import type { AvailableTestItem } from "../../../../../types/dashboard";
import Link from "next/link";
import { BookOpen, Layers, FileText, Loader2, Award } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import "./examDetails.css";

const normalizeTestType = (value?: string | null): string => {
  const raw = (value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (raw === "topicwise") return "topic_wise";
  if (raw === "multitopic") return "multi_topic";
  if (raw === "fulllength") return "full_length";
  if (raw === "subjectwise") return "subject_wise";
  return raw;
};

export default function SubjectsPage() {
  const params = useParams();
  const router = useRouter();
  const examId = params.examId as string;
  const [subjects, setSubjects] = useState<any[]>([]);
  const [examType, setExamType] = useState<any>(null);
  const [tests, setTests] = useState<AvailableTestItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [subjectsRes, examRes] = await Promise.all([
          getData(`${ENDPOINTS.EXAMS}/${examId}/subjects`),
          getData(`${ENDPOINTS.EXAMS}/${examId}`),
        ]);

        const subjectsList = Array.isArray(subjectsRes) ? subjectsRes : [];
        setSubjects(subjectsList);
        if (examRes) {
          setExamType(examRes);
        }

        try {
          const examTests = await dashboardService.getExamTests(
            examId,
            subjectsList,
          );
          setTests(examTests);
        } catch {
          setTests([]);
        }
      } catch (err: any) {
        const errData = err.response?.data;
        setError(
          typeof errData === "string"
            ? errData
            : errData?.message || "Failed to fetch data",
        );
      } finally {
        setIsLoading(false);
      }
    };
    if (examId) fetchData();
  }, [examId]);

  const [isStarting, setIsStarting] = useState(false);

  const serverCounts = examType?.test_counts ?? examType?.testCounts ?? null;

  const fallbackCounts = tests.reduce(
    (acc, test) => {
      const type = normalizeTestType(test.testType);
      if (type === "topic_wise") acc.topic_wise += 1;
      else if (type === "multi_topic") acc.multi_topic += 1;
      else if (type === "full_length") acc.full_length += 1;
      else if (type === "subject_wise") acc.subject_wise += 1;
      return acc;
    },
    {
      topic_wise: 0,
      multi_topic: 0,
      full_length: 0,
      subject_wise: 0,
    },
  );

  const testTypeCounts = {
    total:
      typeof serverCounts?.total === "number"
        ? serverCounts.total
        : tests.length,
    topic_wise:
      typeof serverCounts?.topic_wise === "number"
        ? serverCounts.topic_wise
        : fallbackCounts.topic_wise,
    multi_topic:
      typeof serverCounts?.multi_topic === "number"
        ? serverCounts.multi_topic
        : fallbackCounts.multi_topic,
    full_length:
      typeof serverCounts?.full_length === "number"
        ? serverCounts.full_length
        : fallbackCounts.full_length,
    subject_wise:
      typeof serverCounts?.subject_wise === "number"
        ? serverCounts.subject_wise
        : fallbackCounts.subject_wise,
  };

  const testBreakdownItems = [
    {
      key: "topic_wise",
      label: "Topic-Wise Tests",
      description: "Focused practice on individual topics",
      count: testTypeCounts.topic_wise,
      icon: BookOpen,
      tone: "indigo",
    },
    {
      key: "multi_topic",
      label: "Multi-Topic Tests",
      description: "Combined tests across multiple topics",
      count: testTypeCounts.multi_topic,
      icon: Layers,
      tone: "violet",
    },
    {
      key: "full_length",
      label: "Full-Length Tests",
      description: "Complete exam-pattern mock tests",
      count: testTypeCounts.full_length,
      icon: FileText,
      tone: "emerald",
    },
    ...(testTypeCounts.subject_wise > 0
      ? [
          {
            key: "subject_wise",
            label: "Subject-Wise Tests",
            description: "Comprehensive subject-level tests",
            count: testTypeCounts.subject_wise,
            icon: Award,
            tone: "amber",
          },
        ]
      : []),
  ];

  const getSubjectTestStats = (subject: any) => {
    const subjId = String(subject.id ?? subject._id ?? "");
    const subjName = String(subject.name ?? "").trim().toLowerCase();
    const matchingTests = tests.filter((test) => {
      if (subjId && test.subjectId && String(test.subjectId) === subjId) {
        return true;
      }
      if (subjName && test.subjectName?.trim().toLowerCase() === subjName) {
        return true;
      }
      return false;
    });

    const counts = matchingTests.reduce(
      (acc, test) => {
        const type = normalizeTestType(test.testType);
        if (type === "topic_wise") acc.topicWise += 1;
        else if (type === "multi_topic") acc.multiTopic += 1;
        else if (type === "full_length") acc.fullLength += 1;
        return acc;
      },
      { total: matchingTests.length, topicWise: 0, multiTopic: 0, fullLength: 0 },
    );

    return counts;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (error) {
    return <div className="text-red-600 p-4 bg-red-50 rounded-lg">{error}</div>;
  }

  const examName = examType?.name || "Exam";
  const examDesc =
    examType?.description ||
    "Examination designed to evaluate your understanding of various subjects.";

  return (
    <div className="w-full pt-1 px-0.5 pb-10">
      {/* HERO */}
      <section className="dashboard-exam-hero">
        <div className="dashboard-hero-content">
          <span className="dashboard-hero-tag">Competitive Examination</span>
          <h1>{examName}</h1>
          <p>{examDesc}</p>
        </div>
        <button
          className="dashboard-start-btn"
          disabled={isStarting}
          onClick={() => {
            router.push(`/dashboard/exams/${examId}/tests`);
          }}
        >
          {isStarting ? "Loading..." : "Start Exam →"}
        </button>
      </section>

      {/* STATS */}
      <div className="dashboard-hero-stats">
        <div className="dashboard-hero-stat">
          <span>Subjects</span>
          <strong>{subjects.length}</strong>
        </div>
        <div className="dashboard-hero-stat">
          <span>Questions</span>
          <strong>90</strong>
        </div>
        <div className="dashboard-hero-stat">
          <span>Duration</span>
          <strong>180 Min</strong>
        </div>
        <div className="dashboard-hero-stat">
          <span>Attempts</span>
          <strong>3</strong>
        </div>
        <div className="dashboard-hero-stat">
          <span>Difficulty</span>
          <strong>Advanced</strong>
        </div>
      </div>

      {/* MAIN */}
      <div className="dashboard-exam-grid-layout">
        {/* LEFT */}
        <div>
          {/* ABOUT */}
          <div className="dashboard-exam-detail-card">
            <h2>About this Exam</h2>
            <p className="dashboard-exam-about">
              {examName} is a comprehensive examination for students aspiring to
              excel in their respective fields.
              <br />
              <br />
              The examination includes questions from various critical subjects.
            </p>
          </div>

          {/* SUBJECTS */}
          <div className="dashboard-exam-detail-card">
            <h2>Subjects & Tests</h2>

            <div className="dashboard-subject-list">
              {subjects.map((subject, index) => {
                const icons = ["∑", "⚛", "🧪", "📚", "💡", "⚕"];
                const icon = icons[index % icons.length];
                const stats = getSubjectTestStats(subject);
                const breakdownParts = [
                  stats.topicWise > 0 ? `${stats.topicWise} Topic-Wise` : null,
                  stats.multiTopic > 0 ? `${stats.multiTopic} Multi-Topic` : null,
                  stats.fullLength > 0 ? `${stats.fullLength} Full-Length` : null,
                ].filter(Boolean);

                return (
                  <div
                    key={subject.id || subject._id}
                    className="dashboard-subject-item"
                    onClick={() =>
                      router.push(
                        `/dashboard/exams/${examId}/tests?subject=${encodeURIComponent(subject.name || "")}`,
                      )
                    }
                  >
                    <div className="dashboard-subject-icon">{icon}</div>
                    <div className="dashboard-subject-info">
                      <strong>{subject.name || "Subject"}</strong>
                      <span>
                        {breakdownParts.length > 0
                          ? breakdownParts.join(" • ")
                          : stats.total > 0
                            ? `${stats.total} ${stats.total === 1 ? "Test" : "Tests"}`
                            : "No tests yet"}
                      </span>
                    </div>
                    <span className="dashboard-test-count">
                      {stats.total} {stats.total === 1 ? "Test" : "Tests"} →
                    </span>
                  </div>
                );
              })}

              {subjects.length === 0 && (
                <div className="text-center py-4 text-gray-500 text-sm">
                  No subjects available.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div>
          {/* TEST BREAKDOWN */}
          <div className="dashboard-exam-detail-card">
            <div className="dashboard-card-header">
              <h2>Tests Overview</h2>
              <span className="dashboard-total-tests-badge">
                {testTypeCounts.total}{" "}
                {testTypeCounts.total === 1 ? "Test" : "Tests"}
              </span>
            </div>

            <div className="dashboard-test-breakdown-list">
              {testBreakdownItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.key}
                    href={`/dashboard/exams/${examId}/tests?testType=${item.key}`}
                    className="dashboard-test-breakdown-item"
                  >
                    <div
                      className={`dashboard-test-breakdown-icon tone-${item.tone}`}
                    >
                      <Icon size={17} />
                    </div>
                    <div className="dashboard-test-breakdown-info">
                      <strong>{item.label}</strong>
                      <span>{item.description}</span>
                    </div>
                    <div className="dashboard-test-breakdown-count">
                      <strong>{item.count}</strong>
                      <span>{item.count === 1 ? "test" : "tests"}</span>
                    </div>
                  </Link>
                );
              })}
            </div>

            <Link
              href={`/dashboard/exams/${examId}/tests`}
              className="dashboard-view-all-tests-link"
            >
              Browse All Tests →
            </Link>
          </div>

          {/* REQUIREMENTS */}
          <div className="dashboard-exam-detail-card">
            <h2>Before You Start</h2>
            <div className="dashboard-requirements">
              <div className="dashboard-requirement">
                <span className="dashboard-check">✓</span> Stable internet
                connection
              </div>
              <div className="dashboard-requirement">
                <span className="dashboard-check">✓</span> Complete the test
                within the given time
              </div>
              <div className="dashboard-requirement">
                <span className="dashboard-check">✓</span> Do not refresh the
                browser during test
              </div>
              <div className="dashboard-requirement">
                <span className="dashboard-check">✓</span> Each question can
                have one answer
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
