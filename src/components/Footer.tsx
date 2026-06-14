import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="border-t border-[#1e1e1e] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-xl font-bold">
              Dev<span className="text-brand-500">Market</span>
            </p>
            <p className="text-gray-500 text-sm mt-1">
              Marketplace de servicios digitales
            </p>
          </div>
          <div className="flex items-center gap-6 text-sm text-gray-500">
            <Link href="/services" className="hover:text-white transition-colors">
              Servicios
            </Link>
            <Link href="/auth/register" className="hover:text-white transition-colors">
              Crear cuenta
            </Link>
          </div>
        </div>
        <p className="mt-8 text-center text-xs text-gray-600">
          © {new Date().getFullYear()} DevMarket. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  )
}
