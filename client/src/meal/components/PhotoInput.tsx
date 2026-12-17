import { photoAccept } from '../../../../shared/photo/photo.consts';
import type { PhotoProps } from '../types/meal.types';
import { usePhoto } from '../hooks/usePhoto';

export function PhotoInput(props: PhotoProps) {
  const { photo } = props;
  const { picker, error, preview, choose, remove, hidePreview } = usePhoto(props);
  return (
    <div className="photo-input">
      <small id="photo-guidance">Up to 8 MB. Supported files are {photoAccept}.</small>
      <label className="upload">
        <input type="file" ref={picker} accept={photoAccept}
          aria-describedby={error ? 'photo-guidance photo-error' : 'photo-guidance'}
          onChange={event => {
            choose(event.target.files?.[0]);
            event.target.value = '';
          }} />
        {preview && <img src={preview} alt="Meal photo preview" onError={hidePreview} />}
        <strong>{photo ? 'Replace photo' : 'Choose a photo'}</strong>
      </label>
      {photo && (
        <div className="selected-photo">
          <small dir="auto">{photo.name}</small>
          <button type="button" onClick={remove}>Remove photo</button>
        </div>
      )}
      {error && <p id="photo-error" role="alert">{error}{photo && ' Your previous photo is still selected.'}</p>}
    </div>
  );
}
