import { Link } from 'react-router-dom'

import { Surface } from '../components/store-ui'
import { Button } from '../components/ui/button'

function NotFoundPage() {
  return (
    <div className="shop-page shop-page-narrow">
      <Surface className="text-center">
        <p className="shop-eyebrow">404</p>
        <h1>Page not found</h1>
        <p className="mt-3 text-muted-foreground">
          The page you’re looking for doesn’t exist or has been moved.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">Go back home</Link>
        </Button>
      </Surface>
    </div>
  )
}

export default NotFoundPage
