import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
const respond = (message: string, status: number) =>
  NextResponse.json({ message }, { status });
async function handle(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return respond("Hisobga kiring.", 401);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    return respond("Serverda SUPABASE_SERVICE_ROLE_KEY sozlanishi kerak.", 503);
  const service = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
    error,
  } = await service.auth.getUser(token);
  if (error || !user) return respond("Sessiya tugagan. Qayta kiring.", 401);
  const org = await service
    .from("businesses")
    .select("id")
    .eq("code", "ravon-travel")
    .single()
    .throwOnError();
  const scope = () =>
    service.from("members").select("*").eq("business_id", org.data.id);
  const { data: admin } = await scope()
    .eq("user_id", user.id)
    .eq("role", "admin")
    .eq("active", true)
    .maybeSingle()
    .throwOnError();
  if (!admin) return respond("Administrator ruxsati kerak.", 403);
  if (req.method === "GET") {
    const { data } = await scope()
      .eq("role", "employee")
      .order("display_name")
      .throwOnError();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  }
  const body = await req.json();
  const flags = {
    can_create: body.can_create,
    can_edit: body.can_edit,
    can_delete: body.can_delete,
    can_catalog: body.can_catalog,
  };
  if (Object.values(flags).some((v) => typeof v !== "boolean"))
    return respond("Ruxsatlar xato.", 400);
  if (req.method === "PATCH") {
    if (typeof body.active !== "boolean")
      return respond("Faollikni tanlang.", 400);
    const { data } = await service
      .from("members")
      .update({ ...flags, active: body.active })
      .eq("business_id", org.data.id)
      .eq("role", "employee")
      .eq("user_id", body.user_id)
      .select("user_id")
      .maybeSingle()
      .throwOnError();
    return data
      ? respond("Ruxsatlar saqlandi.", 200)
      : respond("Xodim topilmadi.", 404);
  }
  if (
    typeof body.name !== "string" ||
    !body.name.trim() ||
    typeof body.email !== "string" ||
    typeof body.password !== "string" ||
    body.password.length < 8
  )
    return respond("Ism, email va kamida 8 belgili parol kiriting.", 400);
  const result = await service.auth.admin.createUser({
    email: body.email.trim(),
    password: body.password,
    email_confirm: true,
    app_metadata: {
      ravon_employee: {
        ...flags,
        business_id: org.data.id,
        name: body.name.trim(),
      },
    },
  });
  if (result.error)
    return respond(
      "Hisob yaratilmadi. Email bandligini, parol talablarini va migratsiyani tekshiring.",
      400,
    );
  return respond("Xodim yaratildi.", 201);
}
async function endpoint(req: Request) {
  try {
    return await handle(req);
  } catch {
    return respond("So‘rov bajarilmadi. Server sozlamalarini tekshiring.", 500);
  }
}
export { endpoint as GET, endpoint as POST, endpoint as PATCH };
