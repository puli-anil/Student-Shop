import React from 'react';
import { Icon } from './Icons.js';
import { store } from '../store.js';
import { CANNED_PINGS } from '../seedData.js';

const e = React.createElement;

export const ChatModal = ({ listing, onClose }) => {
  const [messages, setMessages] = React.useState([]);
  const [inputText, setInputText] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const user = store.currentUser;
  const messagesEndRef = React.useRef(null);

  React.useEffect(() => {
    // Filter messages relevant to this listing
    const loadListingMessages = () => {
      const filtered = store.pings.filter(p => String(p.listing_id) === String(listing.id));
      setMessages([...filtered]);
    };

    loadListingMessages();
    return store.subscribe(() => {
      loadListingMessages();
    });
  }, [listing]);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputText;
    if (!text || !text.trim() || !user) return;

    setSending(true);
    await store.sendPing(listing.id, text.trim());
    setInputText('');
    setSending(false);
  };

  return e('div', { className: "fixed inset-0 z-50 bg-[#060911]/80 backdrop-blur-md flex items-center justify-center p-4 animate-in" },
    
    e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl glow-cobalt flex flex-col h-[540px] max-h-[90vh] modal-enter relative" },
      
      /* Top Gradient Accent Line */
      e('div', { className: "h-1 w-full bg-gradient-to-r from-[#0052FF] via-[#3874FF] to-[#CCFF00] shrink-0" }),

      /* Chat Header */
      e('div', { className: "bg-gradient-to-r from-[#090E1A] via-[#0C152B] to-[#090E1A] border-b border-[#1A2640] text-white p-4 flex items-center justify-between shadow-md shrink-0 relative overflow-hidden" },
        e('div', { className: "absolute -top-10 -right-10 w-32 h-32 bg-[#0052FF]/20 rounded-full blur-2xl pointer-events-none" }),
        e('div', { className: "flex items-center gap-3 min-w-0 relative z-10" },
          e('div', { className: "relative shrink-0" },
            e('div', { className: "w-10 h-10 rounded-full bg-[#0052FF] border-2 border-[#CCFF00] flex items-center justify-center text-[#CCFF00] font-black font-display shadow-md" },
              listing.seller_label?.charAt(0) || 'S'
            ),
            e('span', { className: "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#CCFF00] border-2 border-[#090E1A] animate-pulse" })
          ),
          e('div', { className: "min-w-0" },
            e('div', { className: "font-display font-bold text-sm text-white flex items-center gap-1.5 flex-wrap" },
              e('span', { className: "truncate max-w-[180px] sm:max-w-[230px]" }, listing.seller_label),
              e('span', { className: "bg-[#0052FF]/25 border border-[#0052FF]/60 text-blue-300 text-[10px] px-2 py-0.5 rounded-full font-sans font-bold shrink-0" }, listing.hostel)
            ),
            e('div', { className: "text-[11px] text-[#CCFF00] font-semibold truncate max-w-[240px]" }, listing.title)
          )
        ),

        e('button', {
          onClick: onClose,
          className: "p-1.5 rounded-full hover:bg-[#111A2E] border border-transparent hover:border-[#1A2640] text-stone-400 hover:text-white transition-all relative z-10 cursor-pointer shrink-0"
        },
          e(Icon, { name: "X", className: "w-5 h-5" })
        )
      ),

      /* Chat Messages Stream */
      e('div', { className: "flex-1 p-4 overflow-y-auto space-y-3 bg-[#060911]/95" },
        messages.length === 0 ? e('div', { className: "text-center py-12 space-y-2.5 animate-in" },
          e('div', { className: "w-14 h-14 rounded-2xl bg-[#0C1220] border border-[#1A2640] text-[#3874FF] flex items-center justify-center mx-auto shadow-md animate-float" },
            e(Icon, { name: "MessageCircle", className: "w-7 h-7" })
          ),
          e('div', { className: "font-bold text-white text-xs" }, 'Campus Live Chat Ready'),
          e('div', { className: "text-[11px] text-stone-400 max-w-xs mx-auto leading-relaxed" }, 'Tap a 1-click quick ping below or type a custom message to connect on campus!')
        ) : messages.map((msg, idx) => {
          const isMe = user && (msg.from_user_name === user.name || msg.from_user_name === user.email);
          return e('div', {
            key: msg.id || idx,
            className: `flex flex-col bubble-enter ${isMe ? 'items-end' : 'items-start'}`
          },
            e('div', {
              className: `max-w-[80%] p-3 rounded-2xl text-xs space-y-1 shadow-md ${isMe ? 'bg-gradient-to-br from-[#0052FF] to-[#1D4ED8] text-white rounded-br-none border border-[#3874FF]/50' : 'bg-[#0C1220] border border-[#1A2640] text-stone-100 rounded-bl-none'}`
            },
              e('div', { className: `text-[10px] font-bold ${isMe ? 'text-[#CCFF00]' : 'text-[#3874FF]'}` },
                isMe ? 'You' : `${msg.from_user_name} (${msg.from_hostel})`
              ),
              e('div', { className: "leading-relaxed" }, msg.note),
              e('div', { className: `text-[9px] text-right ${isMe ? 'text-blue-200' : 'text-stone-500'}` },
                msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'
              )
            )
          );
        }),
        e('div', { ref: messagesEndRef })
      ),

      /* 1-Click Quick Canned Pings Strip */
      e('div', { className: "p-2.5 bg-[#090E1A] border-t border-[#1A2640] overflow-x-auto flex gap-1.5 no-scrollbar shrink-0" },
        CANNED_PINGS.slice(0, 3).map((ping) => 
          e('button', {
            key: ping,
            onClick: () => handleSendMessage(ping),
            className: "bg-[#0C1220] hover:bg-[#111A2E] text-stone-300 hover:text-[#CCFF00] border border-[#1A2640] hover:border-[#CCFF00] px-3 py-1.5 rounded-full text-[10px] font-semibold whitespace-nowrap shadow-xs transition-all hover:-translate-y-0.5 cursor-pointer"
          }, `"${ping}"`)
        )
      ),

      /* Chat Input Bar */
      e('form', {
        onSubmit: (evt) => {
          evt.preventDefault();
          handleSendMessage();
        },
        className: "p-3 bg-[#0C1220] border-t border-[#1A2640] flex items-center gap-2 shrink-0"
      },
        e('input', {
          type: "text",
          value: inputText,
          onChange: (evt) => setInputText(evt.target.value),
          placeholder: "Type a campus message...",
          className: "flex-1 bg-[#060911] border border-[#1A2640] text-white placeholder:text-stone-500 rounded-xl px-3.5 py-2.5 text-xs focus:border-[#3874FF] focus:ring-2 focus:ring-[#0052FF]/30 focus:outline-none transition-all"
        }),

        e('button', {
          type: "submit",
          disabled: !inputText.trim() || sending,
          className: "bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] p-2.5 rounded-xl transition-all shadow-md shadow-[#CCFF00]/25 disabled:opacity-40 shimmer-btn cursor-pointer active:scale-95"
        },
          e(Icon, { name: "Send", className: "w-4 h-4 stroke-[2.5]" })
        )
      )

    )
  );
};
