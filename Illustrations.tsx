import React from 'react';

/**
 * Approved ApplyShapply Logo asset wrapper.
 * Preserves original attached lettering and proportions without stretching or cropping.
 */
export function BrandLogo({ className = 'h-9 sm:h-10' }: { className?: string }) {
  return (
    <span className="inline-flex items-center rounded-lg dark:bg-[#F7F9F5] dark:px-2 dark:py-0.5 transition-colors">
      <img
        src="/assets/aistudio/image_20fef36a.png"
        alt="ApplyShapply — Dhundho. Apply karo. Aage badho."
        referrerPolicy="no-referrer"
        className={`${className} w-auto object-contain mix-blend-multiply dark:mix-blend-normal select-none`}
      />
    </span>
  );
}

/**
 * HOMEPAGE HERO ONLY:
 * Botanical line-art student leaning thoughtfully over a laptop with stacked books and coffee cup,
 * faithful to the approved homepage reference. Zero yellow, zero pink, zero pastel blue.
 */
export function StudentLaptopIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 460 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Illustration of a smiling student with a laptop, books, and coffee"
      role="img"
    >
      {/* Organic sage backdrop blob */}
      <path
        d="M52 292C28 242 26 178 68 128C106 82 146 32 224 22C306 11 392 42 426 112C454 170 442 248 408 292H52Z"
        className="fill-[#DCE7DC] dark:fill-[#1D2B26]"
      />
      {/* Subtle botanical sparkle dashes (top-left) */}
      <path
        d="M94 94L78 82M103 82L96 64M86 108L66 105"
        className="stroke-[#244235] dark:stroke-[#789B83]"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Messy hair bun */}
      <circle
        cx="316"
        cy="86"
        r="29"
        className="fill-[#244235] dark:fill-[#789B83]"
      />
      <path
        d="M298 76C306 66 326 66 334 78M303 94C314 102 329 98 337 88"
        className="stroke-[#F7F9F5] dark:stroke-[#111C19]"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.4"
      />

      {/* Sweaters & Shoulders */}
      <path
        d="M150 240C160 198 186 176 232 172C278 168 326 184 352 232L364 268H142L150 240Z"
        className="fill-[#B9CCBC] dark:fill-[#2D443A] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Sweater ribbed collar & subtle folds */}
      <path
        d="M214 175C228 190 264 190 278 174"
        className="stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M192 204C198 220 202 230 204 242M306 198C312 214 318 228 322 240"
        className="stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Neck */}
      <path
        d="M236 146V174C236 182 260 182 260 174V146"
        className="fill-[#F7F9F5] dark:fill-[#263831] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.2"
      />

      {/* Head & Hair silhouette */}
      <path
        d="M198 106C198 68 228 46 264 50C298 54 316 78 312 116C309 144 286 164 252 162C220 160 198 138 198 106Z"
        className="fill-[#F7F9F5] dark:fill-[#263831] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.4"
      />
      {/* Flowing dark hair framing face */}
      <path
        d="M196 108C194 74 218 44 258 44C294 44 318 68 316 106C315 128 302 146 286 154C296 132 296 100 282 82C268 64 236 66 218 82C208 92 202 102 196 108Z"
        className="fill-[#244235] dark:fill-[#789B83]"
      />
      {/* Loose strand */}
      <path
        d="M214 78C204 88 198 102 202 116"
        className="stroke-[#244235] dark:stroke-[#789B83]"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Expressive eyes, brows, gentle smile */}
      <path
        d="M217 95C223 91 230 91 235 95M252 93C258 89 265 90 270 94"
        className="stroke-[#244235] dark:stroke-[#F8FAF8]"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="226" cy="106" r="3" className="fill-[#244235] dark:fill-[#F8FAF8]" />
      <circle cx="258" cy="105" r="3" className="fill-[#244235] dark:fill-[#F8FAF8]" />
      <path
        d="M240 108C238 115 239 119 244 120"
        className="stroke-[#244235] dark:stroke-[#F8FAF8]"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M234 132C241 139 254 138 261 131"
        className="stroke-[#244235] dark:stroke-[#F8FAF8]"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Subtle earring hoop */}
      <circle
        cx="287"
        cy="128"
        r="6"
        className="stroke-[#244235] dark:stroke-[#B8C8BE]"
        strokeWidth="1.8"
      />

      {/* Thoughtful raised hand resting near chin */}
      <path
        d="M174 226L205 168C210 158 220 152 224 156C228 160 223 172 216 184L204 226"
        className="fill-[#F7F9F5] dark:fill-[#263831] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Open Laptop (front center-left) */}
      <path
        d="M92 204C92 197 98 192 105 192H250C257 192 263 197 264 204L276 292H106L92 204Z"
        className="fill-[#F7F9F5] dark:fill-[#1B2B25] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Little sage heart sticker on laptop lid */}
      <path
        d="M182 248C182 248 170 240 170 232C170 228 173 225 177 225C179.5 225 181 226.5 182 228C183 226.5 184.5 225 187 225C191 225 194 228 194 232C194 240 182 248 182 248Z"
        className="fill-[#789B83] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="1.8"
      />
      {/* Laptop base line */}
      <path
        d="M72 292H408"
        className="stroke-[#244235] dark:stroke-[#789B83]"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Stack of Books (bottom right) */}
      <rect
        x="278"
        y="270"
        width="98"
        height="22"
        rx="4"
        className="fill-[#E7EFE7] dark:fill-[#263831] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.2"
      />
      <rect
        x="286"
        y="250"
        width="88"
        height="20"
        rx="4"
        className="fill-[#B9CCBC] dark:fill-[#35483E] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.2"
      />
      <rect
        x="294"
        y="232"
        width="76"
        height="18"
        rx="4"
        className="fill-[#F7F9F5] dark:fill-[#1D2B26] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.2"
      />

      {/* Takeaway Coffee Cup (right) */}
      <path
        d="M362 226H406L400 292H368L362 226Z"
        className="fill-[#F7F9F5] dark:fill-[#263831] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Coffee sleeve */}
      <path
        d="M364 248H404L402 272H366L364 248Z"
        className="fill-[#789B83] dark:fill-[#4B6B58] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2"
      />
      {/* Lid */}
      <path
        d="M358 226H410L407 216H361L358 226Z"
        className="fill-[#E7EFE7] dark:fill-[#35483E] stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * FIND INTERNSHIPS PAGE ONLY:
 * Small paper-plane decorative motif matching the approved Find Internships visual reference.
 */
export function PaperPlaneMotif({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="132"
        cy="48"
        r="34"
        className="fill-[#E7EFE7] dark:fill-[#1D2B26]"
      />
      <path
        d="M12 72C34 80 56 76 68 62C76 52 72 40 62 42C52 44 54 60 72 64C90 68 106 54 118 42"
        className="stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="4 5"
      />
      <path
        d="M114 34L162 20L138 56L128 43L114 34Z"
        className="fill-[#F7F9F5] dark:fill-[#263831] stroke-[#245C45] dark:stroke-[#B8C8BE]"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M162 20L128 43V54L135 47"
        className="stroke-[#245C45] dark:stroke-[#B8C8BE]"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * INTERNSHIP DETAILS TOP BANNER ACCENT:
 * Subtle botanical/architectural line-art matching the Details reference.
 */
export function DetailsAccentIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="148"
        cy="68"
        r="54"
        className="fill-[#E7EFE7] dark:fill-[#1D2B26]"
      />
      <path
        d="M36 52L24 44M44 42L40 28M30 64L16 64"
        className="stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Crisp isometric studio building / workspace geometry */}
      <path
        d="M66 112V48L118 24L174 52V112H66Z"
        className="fill-[#F7F9F5] dark:fill-[#263831] stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M118 24V112M118 52L174 74M66 66L118 46M80 76H104V112H80V76ZM132 68L162 80V112H132V68Z"
        className="stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * SAVED ROLES EMPTY STATE ILLUSTRATION:
 * Small bookmark motif strictly for Saved Roles empty state.
 */
export function SavedBookmarkIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="70"
        cy="62"
        r="46"
        className="fill-[#E7EFE7] dark:fill-[#1D2B26]"
      />
      <rect
        x="38"
        y="26"
        width="64"
        height="74"
        rx="10"
        className="fill-[#FFFFFF] dark:fill-[#263831] stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="2.2"
      />
      <path
        d="M54 46H86M54 60H80M54 74H72"
        className="stroke-[#B9CCBC] dark:stroke-[#4E695B]"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M78 18H98V52L88 44L78 52V18Z"
        className="fill-[#245C45] dark:fill-[#789B83] stroke-[#244235] dark:stroke-[#F8FAF8]"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * APPLICATION TRACKER PAGE ONLY:
 * Clipboard / checklist illustration with tick marks and a completion badge.
 * Explicitly distinct from Find Internships' paper-plane motif.
 */
export function TrackerClipboardIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Clipboard checklist illustration with completion ticks"
      role="img"
    >
      {/* Organic sage backdrop */}
      <ellipse
        cx="96"
        cy="64"
        rx="64"
        ry="44"
        className="fill-[#E7EFE7] dark:fill-[#1D2B26]"
      />
      {/* Clipboard board */}
      <rect
        x="48"
        y="20"
        width="74"
        height="88"
        rx="10"
        className="fill-[#FFFFFF] dark:fill-[#263831] stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="2.4"
      />
      {/* Top metal clip */}
      <rect
        x="68"
        y="12"
        width="34"
        height="14"
        rx="5"
        className="fill-[#B9CCBC] dark:fill-[#35483E] stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="2.2"
      />
      {/* Checklist Row 1 (ticked) */}
      <path
        d="M60 44L64 48L72 40"
        className="stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="78"
        y1="44"
        x2="108"
        y2="44"
        className="stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Checklist Row 2 (ticked) */}
      <path
        d="M60 64L64 68L72 60"
        className="stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="78"
        y1="64"
        x2="104"
        y2="64"
        className="stroke-[#244235] dark:stroke-[#D6E4DA]"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Checklist Row 3 (ticked) */}
      <path
        d="M60 84L64 88L72 80"
        className="stroke-[#245C45] dark:stroke-[#789B83]"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="78"
        y1="84"
        x2="96"
        y2="84"
        className="stroke-[#789B83] dark:stroke-[#789B83]"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Completion Badge (bottom-right) */}
      <circle
        cx="126"
        cy="86"
        r="20"
        className="fill-[#245C45] dark:fill-[#789B83] stroke-[#F7F9F5] dark:stroke-[#111C19]"
        strokeWidth="3"
      />
      <path
        d="M117 86L123 92L136 79"
        className="stroke-[#FFFFFF] dark:stroke-[#111C19]"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
