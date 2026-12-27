import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSingleStoneEarringsForm from "@/components/admin/AdminSingleStoneEarringsForm";

export default function AdminSingleStoneEarringsPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Single Stone Earrings"
        description="Add fixed-price single stone earrings (minimum ₹1,500) in 9KT, 12KT, 14KT, or 18KT."
      />
      <AdminSingleStoneEarringsForm />
    </div>
  );
}
