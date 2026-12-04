"use client";
import { useEffect, useState } from "react";
import { readText } from "@/lib/ens";
import { useUser } from "./Providers";

// "shan.secondthought.eth" -> "Shan", read live from the user's `friend` ENS record.
export function useFriendName(): string {
  const { name } = useUser();
  const [friend, setFriend] = useState("your friend");
  useEffect(() => {
    if (!name) return;
    let stop = false;
    readText(name, "friend")
      .then((f) => { if (!stop && f) setFriend(f.split(".")[0].replace(/^./, (c) => c.toUpperCase())); })
      .catch(() => undefined);
    return () => { stop = true; };
  }, [name]);
  return friend;
}
