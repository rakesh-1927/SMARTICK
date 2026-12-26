
import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { BiArrowBack } from "react-icons/bi";
import {
  FiSearch,
  FiCalendar,
  FiBookOpen,
  FiEye,
  FiRefreshCw,
  FiArrowUpRight,
  FiFilter,
  FiClock,
} from "react-icons/fi";
import toast from "react-hot-toast";
import { supabase } from "../utils/supabaseClient";
import useUserDetails from "../hooks/useUserDetails";
import AttendanceListModal from "../component/AttendanceListModal";
import AnimatedBackground from "../component/AnimatedBackground";

const PreviousClass = () => {
  const { userDetails } = useUserDetails();

  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Fetch classes and their attendance records
  useEffect(() => {
    let cancelled = false;

    const fetchClasses = async () => {
      if (!userDetails?.lecturer_id) return;

      setIsLoading(true);
      setLoadError(false);

      try {
        // 1. Fetch lecturer's classes
        const { data: classData, error: classError } = await supabase
          .from("classes")
          .select(`
            *,
            lecturers (
              full_name,
              email
            )
          `)
          .eq("lecturer_id", userDetails.lecturer_id)
          .order("created_at", { ascending: false });

        if (classError) throw classError;

        const fetchedClasses = classData || [];

        // 2. Collect all course IDs
        const courseIds = fetchedClasses
          .map((c) => c.course_id)
          .filter(Boolean);

        // 3. Fetch attendance separately
        let attendanceData = [];

        if (courseIds.length > 0) {
          const { data, error: attendanceError } = await supabase
            .from("attendance")
            .select("id, course_id, name, matric_no, timestamp")
            .in("course_id", courseIds);

          if (attendanceError) throw attendanceError;

          attendanceData = data || [];
        }

        // 4. Attach attendance to the matching class
        const formattedData = fetchedClasses.map((c) => ({
          ...c,

          lecturer: c.lecturers
            ? {
                fullName: c.lecturers.full_name,
                email: c.lecturers.email,
              }
            : null,

          attendance: attendanceData.filter(
            (student) => student.course_id === c.course_id
          ),
        }));

        if (!cancelled) {
          setClasses(formattedData);
        }
      } catch (err) {
        console.error("Error fetching classes or attendance:", err);

        if (!cancelled) {
          setLoadError(true);
          toast.error(
            err.message || "Unable to load attendance records."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchClasses();

    return () => {
      cancelled = true;
    };
  }, [userDetails?.lecturer_id]);

  // Search and date filters
  const filteredClasses = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return classes.filter((c) => {
      const courseCode = String(c.course_code || "").toLowerCase();
      const courseName = String(c.course_name || "").toLowerCase();
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch =
        courseCode.includes(search) || courseName.includes(search);

      if (!matchesSearch) return false;

      if (dateFilter === "all") return true;

      if (!c.date) return false;

      const classDate = new Date(c.date);

      if (Number.isNaN(classDate.getTime())) return false;

      classDate.setHours(0, 0, 0, 0);

      if (dateFilter === "today") {
        return classDate.getTime() === today.getTime();
      }

      if (dateFilter === "week") {
        const weekAgo = new Date(today);
        weekAgo.setDate(today.getDate() - 7);

        return classDate >= weekAgo && classDate <= today;
      }

      if (dateFilter === "month") {
        return (
          classDate.getMonth() === today.getMonth() &&
          classDate.getFullYear() === today.getFullYear()
        );
      }

      return true;
    });
  }, [classes, searchTerm, dateFilter]);

  // Format date
  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Open attendance modal
  const openAttendance = (classItem) => {
    setSelectedClass(classItem);
    setIsModalOpen(true);
  };

  return (
    <main className="pc-page relative isolate min-h-screen overflow-hidden px-4 pb-16 pt-7 sm:px-6 lg:px-10">
      <AnimatedBackground />

      <div className="pc-content relative z-10 mx-auto w-full max-w-7xl">

        {/* Top navigation */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/classDetails"
            className="pc-back inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition"
          >
            <BiArrowBack size={18} />
            Back to Classes
          </Link>

          <div className="pc-live inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-medium">
            <span className="pc-live-dot" />
            Lecturer Dashboard
          </div>
        </div>

        {/* Page heading */}
        <section className="mb-8">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-cyan-300">
            <FiClock size={15} />
            CLASS MANAGEMENT
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Previous{" "}
            <span className="pc-gradient-text">Classes</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
            Review your class history, find a course, and open attendance
            records whenever you need them.
          </p>
        </section>

        {/* Summary cards */}
        <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="pc-stat-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-slate-400">Total classes</p>
                <p className="mt-2 text-3xl font-bold text-white">
                  {isLoading ? "—" : classes.length}
                </p>
              </div>

              <div className="pc-stat-icon pc-stat-icon-cyan">
                <FiBookOpen size={22} />
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              All classes assigned to you
            </p>
          </div>

          <div className="pc-stat-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-slate-400">Today's classes</p>

                <p className="mt-2 text-3xl font-bold text-white">
                  {isLoading
                    ? "—"
                    : classes.filter((c) => {
                        if (!c.date) return false;

                        const d = new Date(c.date);
                        const now = new Date();

                        return (
                          !Number.isNaN(d.getTime()) &&
                          d.getDate() === now.getDate() &&
                          d.getMonth() === now.getMonth() &&
                          d.getFullYear() === now.getFullYear()
                        );
                      }).length}
                </p>
              </div>

              <div className="pc-stat-icon pc-stat-icon-purple">
                <FiCalendar size={22} />
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              Classes dated today
            </p>
          </div>

          <div className="pc-stat-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-slate-400">Filtered results</p>

                <p className="mt-2 text-3xl font-bold text-white">
                  {isLoading ? "—" : filteredClasses.length}
                </p>
              </div>

              <div className="pc-stat-icon pc-stat-icon-blue">
                <FiFilter size={22} />
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              Matching your current search
            </p>
          </div>

        </section>

        {/* Class history table */}
        <section className="pc-table-panel overflow-hidden rounded-2xl">

          <div className="flex flex-col gap-4 border-b border-white/[0.07] p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">

            <div>
              <h2 className="text-lg font-bold text-white sm:text-xl">
                Class History
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Search and filter your previous classes.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">

              <div className="pc-search-box flex min-w-0 items-center gap-2 rounded-xl px-3 sm:w-64">
                <FiSearch className="shrink-0 text-cyan-300" size={18} />

                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search course..."
                  aria-label="Search classes by course"
                  className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-500"
                />

                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="text-xs text-slate-400 transition hover:text-white"
                    aria-label="Clear search"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="pc-select-wrap flex items-center gap-2 rounded-xl px-3">
                <FiCalendar className="shrink-0 text-cyan-300" size={17} />

                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  aria-label="Filter classes by date"
                  className="w-full cursor-pointer bg-transparent py-3 text-sm text-slate-200 outline-none sm:w-auto"
                >
                  <option value="all">All dates</option>
                  <option value="today">Today</option>
                  <option value="week">Last 7 days</option>
                  <option value="month">This month</option>
                </select>
              </div>

            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="pc-table w-full min-w-[600px] text-left text-sm">

              <thead>
                <tr>
                  <th className="px-6 py-4">S/N</th>
                  <th className="px-6 py-4">Course</th>
                  <th className="px-6 py-4">Class date</th>
                  <th className="px-6 py-4">Record</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={`skeleton-${i}`}>
                      <td className="px-6 py-5">
                        <div className="pc-skeleton h-4 w-8 rounded" />
                      </td>

                      <td className="px-6 py-5">
                        <div className="pc-skeleton h-4 w-28 rounded" />
                      </td>

                      <td className="px-6 py-5">
                        <div className="pc-skeleton h-4 w-24 rounded" />
                      </td>

                      <td className="px-6 py-5">
                        <div className="pc-skeleton h-6 w-20 rounded-full" />
                      </td>

                      <td className="px-6 py-5">
                        <div className="pc-skeleton ml-auto h-8 w-20 rounded-lg" />
                      </td>
                    </tr>
                  ))

                ) : loadError ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <FiRefreshCw
                        className="mx-auto mb-3 text-cyan-300"
                        size={28}
                      />

                      <p className="font-semibold text-white">
                        Couldn't load your classes
                      </p>

                      <p className="mt-2 text-sm text-slate-400">
                        Check your connection and try refreshing the page.
                      </p>

                      <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="pc-primary-btn mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                      >
                        <FiRefreshCw size={15} />
                        Retry
                      </button>
                    </td>
                  </tr>

                ) : filteredClasses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">

                      <div className="pc-empty-icon mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl">
                        <FiBookOpen size={25} />
                      </div>

                      <p className="font-semibold text-white">
                        {classes.length === 0
                          ? "No previous classes yet"
                          : "No matching classes"}
                      </p>

                      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-400">
                        {classes.length === 0
                          ? "Once your classes are recorded, they will appear here."
                          : "Try a different course name or date filter."}
                      </p>

                      {(searchTerm || dateFilter !== "all") && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchTerm("");
                            setDateFilter("all");
                          }}
                          className="mt-4 text-sm font-semibold text-cyan-300 transition hover:text-white"
                        >
                          Clear filters
                        </button>
                      )}

                    </td>
                  </tr>

                ) : (
                  filteredClasses.map((c, i) => (
                    <tr key={c.course_id ?? `${c.course_code}-${i}`}>

                      <td className="px-6 py-5 text-slate-500">
                        {String(i + 1).padStart(2, "0")}
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">

                          <div className="pc-course-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                            <FiBookOpen size={18} />
                          </div>

                          <div>
                            <p className="font-semibold text-white">
                              {c.course_code || "Untitled course"}
                            </p>

                            {c.course_name && (
                              <p className="mt-1 max-w-48 truncate text-xs text-slate-500">
                                {c.course_name}
                              </p>
                            )}
                          </div>

                        </div>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2 text-slate-300">
                          <FiCalendar
                            size={15}
                            className="shrink-0 text-slate-500"
                          />
                          {formatDate(c.date)}
                        </div>
                      </td>

                      <td className="px-6 py-5">
                        <span className="pc-record-badge inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium">
                          <span className="pc-record-dot" />
                          {c.attendance?.length || 0} Students
                        </span>
                      </td>

                      <td className="px-6 py-5 text-right">
                        <button
                          type="button"
                          onClick={() => openAttendance(c)}
                          className="pc-view-btn inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                        >
                          <FiEye size={16} />
                          View
                          <FiArrowUpRight size={14} />
                        </button>
                      </td>

                    </tr>
                  ))
                )}
              </tbody>

            </table>
          </div>

          {/* Table footer */}
          {!isLoading && !loadError && filteredClasses.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-white/[0.07] px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">

              <p>
                Showing{" "}
                <span className="font-semibold text-slate-300">
                  {filteredClasses.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-300">
                  {classes.length}
                </span>{" "}
                classes
              </p>

              <p className="flex items-center gap-2">
                <span className="pc-live-dot" />
                Attendance records can be opened from the table
              </p>

            </div>
          )}

        </section>

        {/* Bottom note */}
        <div className="mt-5 flex items-start gap-3 px-1 text-xs leading-5 text-slate-500">
          <FiClock className="mt-0.5 shrink-0 text-cyan-400" size={15} />

          <p>
            Your class history is loaded from Smartickk. Use the View action
            to open the attendance details for an individual class.
          </p>
        </div>

      </div>

      {/* Attendance modal */}
      <AttendanceListModal
        isOpen={isModalOpen}
        selectedClass={selectedClass}
        onClose={() => setIsModalOpen(false)}
      />

    </main>
  );
};

export default PreviousClass;
