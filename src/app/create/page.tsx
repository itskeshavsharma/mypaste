import { PasteForm } from "@/components/PasteForm";
import { MyPastesSidebar } from "@/components/MyPastesSidebar";

export default function CreatePastePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
        <div className="min-w-0">
          <PasteForm mode="create" />
        </div>
        <div className="min-w-0">
          <MyPastesSidebar />
        </div>
      </div>
    </div>
  );
}
