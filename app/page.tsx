"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { User } from "@supabase/supabase-js";

type Bookmark = {
  id: string;
  title: string;
  url: string;
  user_id: string;
  created_at: string;
};

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  // ================= AUTH =================
  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        setUser(data.session.user);
        fetchBookmarks(data.session.user.id);
      }
    };

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        fetchBookmarks(session.user.id);
      } else {
        setUser(null);
        setBookmarks([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // ================= FETCH =================
  const fetchBookmarks = async (userId: string) => {
    const { data } = await supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (data) setBookmarks(data);
  };

  // ================= REALTIME =================
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("bookmarks-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookmarks",
          filter: `user_id=eq.${user.id}`,
        },
        () => fetchBookmarks(user.id)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // ================= ADD OR UPDATE =================
  const handleSubmit = async () => {
    if (!title.trim() || !url.trim() || !user) return;

    if (editingId) {
      // UPDATE
      const { error } = await supabase
        .from("bookmarks")
        .update({ title, url })
        .eq("id", editingId)
        .eq("user_id", user.id);

      if (!error) {
        setBookmarks((prev) =>
          prev.map((b) =>
            b.id === editingId ? { ...b, title, url } : b
          )
        );
      }

      setEditingId(null);
    } else {
      // ADD
      const { data } = await supabase
        .from("bookmarks")
        .insert({ title, url, user_id: user.id })
        .select()
        .single();

      if (data) {
        setBookmarks((prev) => [data, ...prev]);
      }
    }

    setTitle("");
    setUrl("");
  };

  // ================= DELETE =================
  const deleteBookmark = async (id: string) => {
    if (!user) return;

    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (!error) {
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
    }
  };

  // ================= START EDIT =================
  const startEdit = (bookmark: Bookmark) => {
    setEditingId(bookmark.id);
    setTitle(bookmark.title);
    setUrl(bookmark.url);
  };

  const signInWithGoogle = async () => {
    await supabase.auth.signInWithOAuth({ provider: "google" });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  // ================= UI =================
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <button
          onClick={signInWithGoogle}
          className="bg-black text-white px-6 py-3 rounded"
        >
          Login with Google
        </button>
      </div>
    );
  }

  const filteredBookmarks = bookmarks.filter((b) =>
    b.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen p-8 flex flex-col items-center gap-6">
      <h1 className="text-2xl font-bold">Smart Bookmark App 🔖</h1>
      <p className="text-sm text-gray-600">{user.email}</p>

      {/* Search */}
      <input
        type="text"
        placeholder="Search..."
        className="border p-2 rounded w-full max-w-md"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Add / Edit Form */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Title"
          className="border p-2 rounded"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          type="text"
          placeholder="URL"
          className="border p-2 rounded"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          onClick={handleSubmit}
          className="bg-green-500 text-white px-4 rounded"
        >
          {editingId ? "Update" : "Add"}
        </button>
      </div>

      {/* Bookmark List */}
      <div className="w-full max-w-md space-y-3">
        {filteredBookmarks.map((bookmark) => (
          <div
            key={bookmark.id}
            className="border p-3 rounded flex justify-between items-center"
          >
            <div>
              <h2 className="font-semibold">{bookmark.title}</h2>
              <a
                href={bookmark.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 text-sm"
              >
                {bookmark.url}
              </a>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => startEdit(bookmark)}
                className="bg-yellow-500 text-white px-2 py-1 rounded"
              >
                Edit
              </button>
              <button
                onClick={() => deleteBookmark(bookmark.id)}
                className="bg-red-500 text-white px-2 py-1 rounded"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={signOut}
        className="bg-red-600 text-white px-4 py-2 rounded mt-4"
      >
        Logout
      </button>
    </div>
  );
}
