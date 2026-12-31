export default function EditLoading() {
  return (
    <div className="min-h-dvh bg-[#F3EDE3] text-[#1E1B19] flex items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="w-10 h-10 rounded-full border-3 border-[#4A1220]/20 border-t-[#4A1220] animate-spin" />
        <p className="text-sm font-semibold text-[#4A1220]">
          جاري فتح لوحة التعديل...
        </p>
      </div>
    </div>
  );
}
