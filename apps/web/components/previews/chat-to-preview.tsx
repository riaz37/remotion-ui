"use client";

import { ChatToPreview } from "../../registry/bases/default/scenes/chat-to-preview";

/** The preview floods at 3.8s; `holdSeconds={5.38}` wipes both panes across frame 171 of 190. */
export const ChatToPreviewPreview: React.FC = () => <ChatToPreview holdSeconds={5.38} />;
