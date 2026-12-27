import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface ProjectBody {
  projectName: string;
  reraNumber?: string;
  city: string;
  locality: string;
  description: string;
  commissionTermsPrivate?: string;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = (await request.json()) as ProjectBody;
  if (
    !body.projectName?.trim() ||
    !body.city?.trim() ||
    !body.locality?.trim() ||
    !body.description?.trim()
  ) {
    return NextResponse.json(
      { error: "Project name, city, locality, and description are required." },
      { status: 400 }
    );
  }

  // Ensure builder profile exists
  const { data: builder } = await supabase
    .from("builders")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!builder) {
    return NextResponse.json(
      { error: "Please complete your Builder profile in Network Onboarding first." },
      { status: 400 }
    );
  }

  const { data: project, error } = await supabase
    .from("builder_projects")
    .insert({
      builder_id: builder.id,
      project_name: body.projectName.trim(),
      rera_number: body.reraNumber?.trim() || null,
      city: body.city.trim(),
      locality: body.locality.trim(),
      description: body.description.trim(),
      commission_terms_private: body.commissionTermsPrivate?.trim() || null,
      status: "submitted",
      created_by: user.id,
    })
    .select("id, project_code")
    .single();

  if (error || !project) {
    return NextResponse.json(
      { error: error?.message || "Failed to submit project." },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "builder_project_submitted",
    entity_type: "builder_projects",
    entity_id: project.id,
    metadata: { project_code: project.project_code },
  });

  return NextResponse.json({ projectCode: project.project_code });
}
