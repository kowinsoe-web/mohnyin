import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fetchTravelPosts, type TravelPost, type TravelComment } from "@/lib/travel";
import { Button } from "@/components/ui/button";
import { SectionsPanel } from "@/components/admin/AdminPanels";
import type { Section } from "@/lib/data";
import { TravelPostEditor } from "@/components/admin/TravelPostEditor";

export function TravelPanel({ sections, refreshSections }: { sections: Section[]; refreshSections: () => void }) {
  const [posts, setPosts] = useState<TravelPost[]>([]);
  const [comments, setComments] = useState<TravelComment[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<TravelPost | null>(null);
  const load = useCallback(async () => { setError(""); try { const [rows, result] = await Promise.all([fetchTravelPosts(true), supabase.from("travel_comments").select("*").order("created_at", { ascending: false })]); if (result.error) throw result.error; setPosts(rows); setComments(result.data); } catch { setError("ကြော်ငြာများ ရယူမရပါ။ ပြန်ကြိုးစားပါ။"); } }, []);
  useEffect(() => { void load(); }, [load]);
  async function mutate(table: "travel_posts" | "travel_comments", id: string, visible?: boolean) {
    if (visible === undefined && !confirm("ဖျက်ရန် သေချာပါသလား။")) return;
    setBusy(true);
    try { const query = visible === undefined ? supabase.from(table).delete().eq("id", id) : supabase.from("travel_posts").update({ is_visible: visible }).eq("id", id); const { error: issue } = await query; if (issue) throw issue; await load(); toast.success("သိမ်းဆည်းပြီးပါပြီ။"); } catch { toast.error("သိမ်းဆည်းမရပါ။"); } finally { setBusy(false); }
  }
  return <div className="space-y-6"><h2 className="text-lg font-bold text-primary">ခရီးသွားလမ်းညွှန်</h2><SectionsPanel rows={sections.filter(s => s.key === "travel")} refresh={refreshSections} /><div className="flex items-center justify-between"><h3 className="font-bold">ကြော်ငြာများ ({posts.length})</h3><Button variant="outline" size="icon" aria-label="လမ်းညွှန်စာရင်း အသစ်ရယူရန်" onClick={load}><RefreshCw /></Button></div>{error && <p role="alert" className="text-destructive">{error}</p>}{posts.map(post => <article key={post.id} className="space-y-3 rounded-lg border border-border bg-card p-3"><div className="flex items-start gap-2"><div className="min-w-0 flex-1"><h3 className="break-words font-bold">{post.name}</h3><p className="break-words text-sm text-primary">{post.town || "မြို့မသတ်မှတ်ရသေး"} · {post.category}</p></div><Button size="icon" variant="outline" disabled={busy} aria-label={post.is_visible ? "ကြော်ငြာဖျောက်မည်" : "ကြော်ငြာပြမည်"} onClick={() => mutate("travel_posts", post.id, !post.is_visible)}>{post.is_visible ? <Eye /> : <EyeOff />}</Button><Button size="icon" variant="outline" disabled={busy} aria-label="လမ်းညွှန်ကြော်ငြာ ပြင်မည်" onClick={() => setEditing(post)}><Pencil /></Button><Button size="icon" variant="destructive" disabled={busy} aria-label="လမ်းညွှန်ကြော်ငြာ ဖျက်မည်" onClick={() => mutate("travel_posts", post.id)}><Trash2 /></Button></div><p className="whitespace-pre-wrap break-words text-sm">{post.description}</p><p className="break-words text-xs text-muted-foreground">{post.phone} · {post.viber} · {post.facebook_url}</p></article>)}<h3 className="font-bold">မှတ်ချက် / မေးမြန်းမှုများ ({comments.length})</h3>{comments.map(comment => <article key={comment.id} className="flex items-start gap-3 border-b border-border pb-3"><div className="min-w-0 flex-1"><p className="break-words text-xs text-primary">{posts.find(p => p.id === comment.post_id)?.name}</p><p className="break-words font-bold">{comment.name}</p><p className="whitespace-pre-wrap break-words text-sm">{comment.body}</p></div><Button variant="destructive" size="icon" disabled={busy} aria-label="လမ်းညွှန်မှတ်ချက် ဖျက်မည်" onClick={() => mutate("travel_comments", comment.id)}><Trash2 /></Button></article>)}{editing && <TravelPostEditor key={editing.id} post={editing} onClose={() => setEditing(null)} onSaved={load} />}</div>;
}