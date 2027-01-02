import glow from "@/assets/logo/logo-glow.webp";

export function HeroLogo({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`} style={{ height: "170px" }}>
      <img
        alt="Zod logo"
        src={glow}
        width={200}
        height={170}
        fetchPriority="high"
        className="block mx-auto my-0! animate-fade-in motion-reduce:animate-none"
        style={{ height: "100%", width: "auto" }}
      />
    </div>
  );
}
