"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import MeetingBanner from "@/components/public/05_meeting/MeetingBanner";
import MeetingList from "@/components/public/05_meeting/MeetingList";
import MeetingPagination from "@/components/public/05_meeting/MeetingPagination";
import RecommendedMeeting from "@/components/public/05_meeting/RecommendedMeeting";
import { getPublicEvents } from "@/lib/conference/api";
import type { PublicEventCard } from "@/lib/conference/types";
import styles from "./meeting.module.css";

const PAGE_SIZE = 4;

export default function PublicMeetingPage() {
  const [inputValue, setInputValue] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [meetings, setMeetings] = useState<PublicEventCard[]>([]);
  const [recommended, setRecommended] = useState<PublicEventCard[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true); setError("");
      try {
        const [list, featured] = await Promise.all([
          getPublicEvents({ page, pageSize: PAGE_SIZE, search: searchTerm }),
          searchTerm ? Promise.resolve(null) : getPublicEvents({ page: 1, pageSize: 5, scope: "featured" }).catch(() => null),
        ]);
        if (!active) return;
        setMeetings(list.data); setTotalPages(Math.max(list.pagination.totalPages, 1)); setRecommended(featured?.data ?? []);
      } catch { if (active) setError("ไม่สามารถโหลดข้อมูลงานประชุมได้"); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [page, searchTerm, reload]);

  const submit = () => { setPage(1); setSearchTerm(inputValue.trim()); };
  return <div className={styles.pageWrapper}>
    <MeetingBanner />
    <div className={styles.container}>
      <div className={styles.searchSection}>
        <div className={styles.searchHeader}><h2 className={styles.searchTitle}>ค้นหาการประชุม</h2><span className={styles.searchSubtitle}>งานประชุมและอบรมสัมมนา</span></div>
        <div className={styles.searchRow}>
          <div className={styles.inputWrap}><Search size={18} className={styles.inputIcon} /><input className={`${styles.input} ThaiFont`} placeholder="ค้นหาชื่องานประชุม..." value={inputValue} onChange={(event) => setInputValue(event.target.value)} onKeyDown={(event) => event.key === "Enter" && submit()} /></div>
          <button type="button" className={`${styles.searchButton} ThaiFont`} onClick={submit}>ค้นหา</button>
        </div>
      </div>
      {!searchTerm && <RecommendedMeeting meetings={recommended} />}
      {loading ? <p className="ThaiFont">กำลังโหลดงานประชุม...</p> : error ? <div><p className="ThaiFont">{error}</p><button type="button" onClick={() => setReload((value) => value + 1)}>ลองใหม่</button></div> : <MeetingList meetings={meetings} />}
      {!loading && !error && <MeetingPagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
    </div>
  </div>;
}
