import { NextRequest, NextResponse } from "next/server";
import { formatPharmacyDisplayName, registerMockGraduate } from "@/lib/server/pharmacy-auth/mock-adapter";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const idNumber = typeof body.idNumber === "string" ? body.idNumber : "";
    const university = typeof body.university === "string" ? body.university : "";
    const email = typeof body.email === "string" ? body.email : "";
    const phone = typeof body.phone === "string" ? body.phone : "";
    const password = typeof body.password === "string" ? body.password : "";

    const identity = registerMockGraduate({ idNumber, university, email, phone, password });
    if (!identity) {
      return NextResponse.json(
        { code: "REGISTER_NOT_ELIGIBLE", title: "ไม่พบข้อมูลรายชื่อในระบบ ไม่สามารถสมัครสมาชิกได้" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        user: {
          displayName: formatPharmacyDisplayName(identity),
          pharmacistLicense: identity.pharmacistLicense,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { code: "REGISTER_UNAVAILABLE", title: "ไม่สามารถลงทะเบียนได้ในขณะนี้" },
      { status: 503 }
    );
  }
}
