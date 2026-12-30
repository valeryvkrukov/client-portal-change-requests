import { NextResponse } from "next/server";
import Stripe from "stripe";

export async function POST(req: Request) {
    try {
        const { crId, crNumber, title, amount, projectName } = await req.json();
        const stripeSecret = process.env.STRIPE_SECRET_KEY;
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

        if (!stripeSecret || !stripeSecret.startsWith("sk_")) {
            return NextResponse.json({
                demoMode: true,
                redirectUrl: `${appUrl}/billing?paid_cr=${crId}`,
            });
        }

        const stripe = new Stripe(stripeSecret);

        const session = await stripe.checkout.sessions.create({
            mode: "payment",
            payment_method_types: ["card"],
            line_items: [
                {
                    price_data: {
                        currency: "usd",
                        product_data: {
                            name: `${crNumber}: ${title}`,
                            description: `Approved Change Request for ${projectName}`,
                        },
                        unit_amount: Math.round(Number(amount) * 100),
                    },
                    quantity: 1,
                },
            ],
            success_url: `${appUrl}/billing?paid_cr=${crId}&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${appUrl}/billing?canceled=1`,
        });

        return NextResponse.json({ url: session.url });
    } catch (err) {
        return NextResponse.json({ error: (err as Error).message }, { status: 500 });
    }
}
