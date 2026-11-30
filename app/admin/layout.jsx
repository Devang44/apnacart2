import AdminLayout from "@/components/admin/AdminLayout";

export const metadata = {
    title: "ApnaCart - Admin",
    description: "ApnaCart - Admin",
};

export default function RootAdminLayout({ children }) {

    return (
        <>
            <AdminLayout>
                {children}
            </AdminLayout>
        </>
    );
}
