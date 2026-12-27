import { errorText } from '../../utils/errors'
import { art } from '../../utils/menu'
import Button from './Button'
import './Loader.css'

/** Shows a loading mascot, or the error with a retry button when `error` is set */
export default function Loader({ error, onRetry }) {
  return (
    <div className="loader" role="status">
      <img src={art(error ? 'sleepy-cup' : 'coffee-run')} alt="" className={error ? '' : 'loader__run'} />
      <p>{error ? errorText(error) : 'Chai power loading…'}</p>
      {error && onRetry && <Button onClick={onRetry}>Try again</Button>}
    </div>
  )
}
