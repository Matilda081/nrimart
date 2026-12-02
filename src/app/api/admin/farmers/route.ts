import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    // 1. Get the currently logged-in user
    const session = await auth();
    console.log("SESSION:", session);
    console.log("USER ROLE:", session?.user?.role);

    // 2. Check if the user is logged in
    if (!session) {
      return NextResponse.json(
        { message: "You must be logged in" },
        { status: 401 }
      );
    }

    //Check if the user is an admin
     if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // 3. Receive the farmer's information
    const body = await req.json();

    // 4. Extract the farmer's information
    const { name, phone, farmName, location, description } = body;

    // 5. Check required fields
    if (!name || !phone || !location) {
      return NextResponse.json(
        { message: "Name, phone number and location are required" },
        { status: 400 }
      );
    }

    const farmer = await prisma.farmer.create({
      data: {
        name,
        phone,
        farmName,
        location,
        description,
      },
    });
     
    return NextResponse.json(
     {
    message: "Farmer registered successfully",
    farmer,
     },
    { status: 201 }
  );

  } catch (error) {
    console.error("Farmer registration error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}