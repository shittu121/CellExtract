import { CellExtractHero } from "./ui/hero-ui";

export default function LandingPage() {
  return (
    <CellExtractHero
      logo="CellExtract"
      navigation={[
        { label: "Features", onClick: () => console.log("Features") },
        { label: "Use Cases", onClick: () => console.log("Use Cases") },
        { label: "Integrations", onClick: () => console.log("Integrations") },
        { label: "Pricing", onClick: () => console.log("Pricing") },
      ]}
      contactButton={{
        label: "Contact Us",
        onClick: () => console.log("Contact Us clicked"),
      }}
      title="Transform Your Data Into"
      highlightedText="Actionable Insights"
      subtitle="CellExtract works with any data source—Excel, PDF, Word, databases, and more. Whether you need customer analysis, report generation, data validation, custom logic, or anything else, we've got you covered. Have a unique use case? Reach out to us for custom solutions."
      ctaButton={{
        label: "Explore Solutions",
        onClick: () => console.log("Explore Solutions clicked"),
      }}
      cryptoIcons={[
        {
          icon: (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <path d="M3 3H21V7H3V3Z" fill="#FF9900" />
              <path d="M3 9H21V13H3V9Z" fill="#FFB84D" />
              <path d="M3 15H21V19H3V15Z" fill="#FF9900" />
            </svg>
          ),
          label: "Data Import",
          position: { x: "10%", y: "20%" },
        },
        {
          icon: (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" fill="none" stroke="#FF9900" strokeWidth="2" />
              <path d="M12 7V12L16 14" stroke="#FFB84D" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ),
          label: "Analytics",
          position: { x: "15%", y: "60%" },
        },
        {
          icon: (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <path d="M3 9L12 3L21 9V21H3V9Z" fill="none" stroke="#FF9900" strokeWidth="2" />
              <path d="M9 21V12H15V21" fill="#FFB84D" />
            </svg>
          ),
          label: "AI Power",
          position: { x: "80%", y: "25%" },
        },
        {
          icon: (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <circle cx="6" cy="12" r="2" fill="#FF9900" />
              <circle cx="12" cy="12" r="2" fill="#FFB84D" />
              <circle cx="18" cy="12" r="2" fill="#FF9900" />
              <path d="M8 12H10M14 12H16" stroke="#FFB84D" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ),
          label: "Integrations",
          position: { x: "75%", y: "65%" },
        },
      ]}
      trustedByText="Trusted by Teams at"
      brands={[
        {
          name: "TechStartups",
          logo: (
            <svg width="100" height="24" viewBox="0 0 100 24" fill="none">
              <text x="0" y="18" fill="rgba(255,255,255,0.5)" fontSize="16" fontWeight="600">
                TechStartups
              </text>
            </svg>
          ),
        },
        {
          name: "Enterprise Co",
          logo: (
            <svg width="100" height="24" viewBox="0 0 100 24" fill="none">
              <text x="0" y="18" fill="rgba(255,255,255,0.5)" fontSize="16" fontWeight="600">
                Enterprise Co
              </text>
            </svg>
          ),
        },
        {
          name: "DataTeams",
          logo: (
            <svg width="90" height="24" viewBox="0 0 90 24" fill="none">
              <text x="0" y="18" fill="rgba(255,255,255,0.5)" fontSize="16" fontWeight="600">
                DataTeams
              </text>
            </svg>
          ),
        },
        {
          name: "AnalyticsHub",
          logo: (
            <svg width="110" height="24" viewBox="0 0 110 24" fill="none">
              <text x="0" y="18" fill="rgba(255,255,255,0.5)" fontSize="16" fontWeight="600">
                AnalyticsHub
              </text>
            </svg>
          ),
        },
        {
          name: "TechStartups",
          logo: (
            <svg width="100" height="24" viewBox="0 0 100 24" fill="none">
              <text x="0" y="18" fill="rgba(255,255,255,0.5)" fontSize="16" fontWeight="600">
                TechStartups
              </text>
            </svg>
          ),
        },
        {
          name: "Enterprise Co",
          logo: (
            <svg width="100" height="24" viewBox="0 0 100 24" fill="none">
              <text x="0" y="18" fill="rgba(255,255,255,0.5)" fontSize="16" fontWeight="600">
                Enterprise Co
              </text>
            </svg>
          ),
        },
      ]}
    />
  );
}
