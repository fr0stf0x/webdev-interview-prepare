import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="text-5xl font-bold">404</p>
      <h1 className="text-lg font-semibold">Không tìm thấy trang này</h1>
      <p className="text-sm text-muted-foreground">
        Trang bạn tìm có thể đã bị xoá, đổi id, hoặc chưa tồn tại.
      </p>
      <Button render={<Link href="/" />}>Về trang chủ</Button>
    </div>
  );
}
