"use client";

import { CommentCallout } from "../../registry/bases/default/scenes/comment-callout";
import { DEMO_COPY } from "@/lib/demo-assets";

/** The reply is typed by 3.7s and `holdSeconds={4.62}` wipes it off across frame 148 of 165. */
export const CommentCalloutPreview: React.FC = () => (
  <CommentCallout
    author={DEMO_COPY.creatorComment.author}
    handle={DEMO_COPY.creatorComment.handle}
    initials="AC"
    body={DEMO_COPY.creatorComment.body}
    highlight="how you built that transition"
    reply="Full breakdown drops Thursday."
    holdSeconds={4.62}
  />
);
