import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const { service_id } = await request.json()
    if (!service_id) {
      return NextResponse.json({ error: 'service_id es requerido' }, { status: 400 })
    }

    const [{ data: service }, { data: buyerProfile }] = await Promise.all([
      supabase
        .from('services')
        .select('*, seller:profiles!seller_id(id, name)')
        .eq('id', service_id)
        .eq('is_active', true)
        .single(),
      supabase.from('profiles').select('id, role').eq('user_id', user.id).single(),
    ])

    if (!service) {
      return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 })
    }
    if (!buyerProfile) {
      return NextResponse.json({ error: 'Perfil no encontrado' }, { status: 404 })
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const seller = (service as any).seller as { id: string; name: string }
    if ((buyerProfile as { id: string; role: string }).role === 'seller' && service.seller_id === (buyerProfile as { id: string }).id) {
      return NextResponse.json({ error: 'No puedes comprar tu propio servicio' }, { status: 400 })
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const adminSupabase = createAdminClient()

    const { data: order, error: orderError } = await adminSupabase
      .from('orders')
      .insert({
        buyer_id: (buyerProfile as { id: string }).id,
        seller_id: seller.id,
        service_id: service.id,
        status: 'pending',
        price_usd: service.price_usd,
        stripe_session_id: '',
      })
      .select()
      .single()

    if (orderError || !order) {
      return NextResponse.json({ error: 'Error creando la orden' }, { status: 500 })
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            unit_amount: Math.round(service.price_usd * 100),
            product_data: {
              name: service.title,
              description: `Servicio de ${seller.name} en DevMarket`,
            },
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${appUrl}/dashboard/buyer?success=true&order_id=${order.id}`,
      cancel_url: `${appUrl}/services/${service.id}?cancelled=true`,
      metadata: {
        order_id: order.id,
        service_id: service.id,
        buyer_id: (buyerProfile as { id: string }).id,
        seller_id: seller.id,
      },
    })

    await adminSupabase
      .from('orders')
      .update({ stripe_session_id: session.id })
      .eq('id', order.id)

    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('Checkout error:', err)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
