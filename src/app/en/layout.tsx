import SiteLayout from "components/SiteLayout";

export default function EnLayout({ children }: { children: React.ReactNode }) {
    return <SiteLayout lang="en">{children}</SiteLayout>;
}
