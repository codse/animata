export default function WorkButton() {
  return (
    <button
      type="button"
      className="group/work relative h-12 overflow-hidden rounded-full bg-purple-950 px-6 text-sm transition-[colors,scale] duration-150 ease-out active:scale-95 motion-reduce:active:scale-100"
    >
      <span className="absolute bottom-0 left-0 h-48 w-full origin-bottom translate-y-full transform overflow-hidden rounded-full bg-white/15 transition-transform duration-300 ease-out group-hover/work:translate-y-14 group-active/work:translate-y-6 group-active/work:bg-white/25"></span>
      <span className="font-semibold text-purple-200">Work with us</span>
    </button>
  );
}
