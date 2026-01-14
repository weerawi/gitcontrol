import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/firebase";
import { collection, getDocs } from "firebase/firestore";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.login) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userLogin = session.user.login;
    console.log("Debug: Checking Firebase for user:", userLogin);

    // Check projects collection
    const projectsRef = collection(db, `users/${userLogin}/projects`);
    const projectsSnap = await getDocs(projectsRef);
    
    const projectsData = [];
    for (const projectDoc of projectsSnap.docs) {
      const projectData = projectDoc.data();
      
      // Get branches for this project
      const branchesRef = collection(db, `users/${userLogin}/projects/${projectDoc.id}/branches`);
      const branchesSnap = await getDocs(branchesRef);
      
      const branches = [];
      for (const branchDoc of branchesSnap.docs) {
        branches.push({
          id: branchDoc.id,
          data: branchDoc.data(),
        });
      }
      
      projectsData.push({
        id: projectDoc.id,
        data: projectData,
        branches,
      });
    }

    return NextResponse.json({
      userLogin,
      projectsCount: projectsSnap.size,
      projects: projectsData,
    });
  } catch (error) {
    console.error("Debug API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch debug data", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
