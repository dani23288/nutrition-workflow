import { photoAccept } from '../../../../shared/photo/photo.consts';
import type { PhotoProps } from '../types/meal.types';
import { usePhoto } from '../hooks/usePhoto';

export function PhotoInput(props: PhotoProps) {
  const { photo, disabled } = props;
  const { picker, error, preview, choose, remove, hidePreview } = usePhoto(props);
  return (
    <div className="photo-input">
      <label className="attachment" aria-disabled={disabled}>
        <input type="file" ref={picker} accept={photoAccept} disabled={disabled}
          aria-describedby={error ? 'photo-guidance photo-error' : 'photo-guidance'}
          onChange={event => {
            choose(event.target.files?.[0]);
            event.target.value = '';
          }} />
        {photo ? 'Replace photo' : 'Add photo'}
      </label>
      <span className="sr-only" id="photo-guidance">Choose an image up to 8 MB. Supported files are {photoAccept}.</span>
      {photo && (
        <div className="selected-photo">
          {preview && <img src={preview} alt="" onError={hidePreview} />}
          <small dir="auto">{photo.name}</small>
          <button type="button" onClick={remove}>Remove photo</button>
        </div>
      )}
      {error && <p id="photo-error" role="alert">{error}</p>}
    </div>
  );
}
