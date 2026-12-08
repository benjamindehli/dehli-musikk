import SiteLayout from "components/SiteLayout";

export default function NoLayout({ children }: { children: React.ReactNode }) {
    return <SiteLayout lang="no">{children}</SiteLayout>;
}
