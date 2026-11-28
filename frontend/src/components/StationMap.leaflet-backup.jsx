import { useEffect, useMemo, useState } from 'react'
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

delete L.Icon.Default.prototype._getIconUrl

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

const GAMBIA_CENTER = [13.4549, -16.5790]
const MAX_STATION_LOCATION_ACCURACY_METERS = 100
const GPS_FIX_TIMEOUT_MS = 30000

function LocationPicker({ position, onChange, editable }) {
  useMapEvents({
    click(event) {
      if (editable) {
        onChange([event.latlng.lat, event.latlng.lng])
      }
    },
  })

  return (
    <Marker
      position={position}
      draggable={editable}
      eventHandlers={{
        dragend(event) {
          const location = event.target.getLatLng()
          onChange([location.lat, location.lng])
        },
      }}
    />
  )
}

function MapViewUpdater({ position, focusPosition }) {
  const map = useMap()

  const targetLat = focusPosition?.[0] ?? position[0]
  const targetLng = focusPosition?.[1] ?? position[1]

  useEffect(() => {
    map.setView(
      [targetLat, targetLng],
      Math.max(map.getZoom(), 15)
    )
  }, [map, targetLat, targetLng])

  return null
}

export default function StationMap({
  latitude,
  longitude,
  radius = 100,
  onLocationChange,
  editable = false,
  height = '450px',
}) {
  const validCoordinates =
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude)) &&
    latitude !== '' &&
    longitude !== '' &&
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined

  const initialPosition = validCoordinates
    ? [Number(latitude), Number(longitude)]
    : GAMBIA_CENTER

 const coordinatesKey = `${latitude ?? ''}:${longitude ?? ''}`

const [positionState, setPositionState] = useState(() => ({
  coordinatesKey,
  position: initialPosition,
}))

const position =
  positionState.coordinatesKey === coordinatesKey
    ? positionState.position
    : initialPosition

  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')

  const [mapStyle, setMapStyle] = useState('satellite')

  // Current location states
  const [currentLocation, setCurrentLocation] = useState(null)
  const [locationAccuracy, setLocationAccuracy] = useState(null)
  const [locationError, setLocationError] = useState('')
  const [locating, setLocating] = useState(false)

  // Controls map movement independently of station coordinates
  const [focusPosition, setFocusPosition] = useState(null)

  const safeRadius = useMemo(() => {
    const value = Number(radius)
    return Number.isFinite(value) && value > 0 ? value : 100
  }, [radius])

  // Update station coordinates
  // Update station coordinates
function updateLocation(newPosition) {
  setPositionState({
    coordinatesKey,
    position: newPosition,
  })

  setFocusPosition(null)

  onLocationChange?.({
    latitude: newPosition[0],
    longitude: newPosition[1],
  })
}

  // Find operator/admin current location
  function findMyLocation() {
    setLocationError('')

    if (!navigator.geolocation) {
      setLocationError(
        'Your browser does not support location services.'
      )
      return
    }

    setLocating(true)
    setLocationAccuracy(null)
    setCurrentLocation(null)

    let watchId
    let bestLocation = null
    let finished = false

    const finish = (errorMessage = '') => {
      if (finished) return
      finished = true
      window.clearTimeout(timeoutId)
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId)

      if (bestLocation && bestLocation.coords.accuracy <= MAX_STATION_LOCATION_ACCURACY_METERS) {
        const userPosition = [
          bestLocation.coords.latitude,
          bestLocation.coords.longitude,
        ]

        updateLocation(userPosition)
        setCurrentLocation(userPosition)
        setLocationAccuracy(bestLocation.coords.accuracy)
        setFocusPosition(userPosition)
      } else {
        const bestAccuracy = bestLocation
          ? `Your best reading was about ${Math.round(bestLocation.coords.accuracy)} metres accuracy. `
          : 'No GPS reading was received. '
        setLocationError(errorMessage || `${bestAccuracy}Turn on device location and precise location for this site, then try outdoors. You can also search for the village and place the pin manually.`)
      }

      setLocating(false)
    }

    const timeoutId = window.setTimeout(
      () => finish(),
      GPS_FIX_TIMEOUT_MS,
    )

    try {
      watchId = navigator.geolocation.watchPosition(
        (location) => {
          if (!bestLocation || location.coords.accuracy < bestLocation.coords.accuracy) {
            bestLocation = location
            setLocationAccuracy(location.coords.accuracy)
          }

          if (bestLocation.coords.accuracy <= MAX_STATION_LOCATION_ACCURACY_METERS) {
            finish()
          }
        },
        (error) => {
          if (error.code === 1) {
            finish('Location permission was denied. Allow location access and precise location for this site in your browser or device settings.')
          }
        },
        {
          enableHighAccuracy: true,
          timeout: GPS_FIX_TIMEOUT_MS,
          maximumAge: 0,
        },
      )
    } catch (error) {
      finish(error.message || 'Unable to get your current location.')
    }
  }

  // Search for places using Photon and Nominatim
  async function searchPlaces() {
    const query = searchQuery.trim()

    if (!query) {
      setSearchError('Please enter a place name.')
      return
    }

    setSearching(true)
    setSearchError('')
    setSearchResults([])

    try {
      const photonParams = new URLSearchParams({
        q: query,
        lat: '13.4549',
        lon: '-16.5790',
        limit: '10',
        lang: 'en',
      })

      const photonResponse = await fetch(
        `https://photon.komoot.io/api/?${photonParams}`
      )

      if (!photonResponse.ok) {
        throw new Error(
          'Place search is temporarily unavailable.'
        )
      }

      const photonData = await photonResponse.json()

      let results = (photonData.features || []).map((feature) => {
        const properties = feature.properties
        const coordinates = feature.geometry.coordinates

        return {
          id: `photon-${properties.osm_type}-${properties.osm_id}`,
          name:
            properties.name ||
            properties.city ||
            properties.district ||
            query,
          display_name: [
            properties.name,
            properties.district,
            properties.city,
            properties.state,
            properties.country,
          ]
            .filter(Boolean)
            .filter(
              (value, index, array) =>
                array.indexOf(value) === index
            )
            .join(', '),
          lat: coordinates[1],
          lon: coordinates[0],
          country: properties.country || '',
        }
      })

      // Prefer Gambian results
      results.sort((a, b) => {
        const aIsGambia = a.country
          .toLowerCase()
          .includes('gambia')

        const bIsGambia = b.country
          .toLowerCase()
          .includes('gambia')

        return Number(bIsGambia) - Number(aIsGambia)
      })

      // Use Nominatim if Photon has no Gambian result
      const hasGambianResult = results.some((result) =>
        result.country.toLowerCase().includes('gambia')
      )

      if (!hasGambianResult) {
        const nominatimParams = new URLSearchParams({
          q: `${query}, The Gambia`,
          format: 'jsonv2',
          addressdetails: '1',
          limit: '8',
          viewbox: '-16.9,13.9,-13.7,13.0',
        })

        const fallbackResponse = await fetch(
          `https://nominatim.openstreetmap.org/search?${nominatimParams}`
        )

        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json()

          const fallbackResults = fallbackData.map((place) => ({
            id: `nominatim-${place.place_id}`,
            name: place.name || query,
            display_name: place.display_name,
            lat: place.lat,
            lon: place.lon,
            country: place.address?.country || '',
          }))

          results = [...fallbackResults, ...results]
        }
      }

      if (results.length === 0) {
        setSearchError(
          'No matching places found. Try another spelling or include The Gambia.'
        )
      } else {
        setSearchResults(results.slice(0, 10))
      }
    } catch (error) {
      setSearchError(
        error.message || 'Unable to search. Please try again.'
      )
    } finally {
      setSearching(false)
    }
  }

  // Select a search result
  function selectPlace(place) {
    const newPosition = [
      Number(place.lat),
      Number(place.lon),
    ]

    if (
      !Number.isFinite(newPosition[0]) ||
      !Number.isFinite(newPosition[1])
    ) {
      setSearchError(
        'This search result has invalid coordinates.'
      )
      return
    }

    updateLocation(newPosition)
    setSearchQuery(place.display_name)
    setSearchResults([])
    setSearchError('')
  }

  return (
    <div className="space-y-3">

      {/* Search controls */}
      {editable && (
        <>
          <div className="flex gap-2">
            <input
              type="search"
              value={searchQuery}
              aria-label="Search for a station location"
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  searchPlaces()
                }
              }}
              placeholder="Search Latrikunda, Brusubi, Bakau..."
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <button
              type="button"
              onClick={searchPlaces}
              disabled={searching}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>

          {searchError && (
            <p className="text-sm text-red-600">
              {searchError}
            </p>
          )}

          {searchResults.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              {searchResults.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => selectPlace(place)}
                  className="block w-full border-b border-slate-100 px-4 py-3 text-left text-sm hover:bg-blue-50 last:border-b-0"
                >
                  <span className="font-semibold text-slate-800">
                    {place.name}
                  </span>

                  <span className="mt-1 block text-xs text-slate-500">
                    {place.display_name}
                  </span>
                </button>
              ))}
            </div>
          )}

          <p className="text-sm text-slate-600">
            Search for a place and select a result to move the pin there.
            Then click the map or drag the pin to the exact station location;
            the coordinates above update automatically.
          </p>

          {/* Current location button */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={findMyLocation}
              disabled={locating}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {locating
                ? 'Waiting for GPS...'
                : '📍 Use my location for station'}
            </button>

            {locating && (
              <p className="text-sm text-slate-600" aria-live="polite">
                Waiting up to 30 seconds for a precise GPS fix
                {locationAccuracy !== null
                  ? `. Best accuracy so far: about ${Math.round(locationAccuracy)} metres.`
                  : '. Keep this page open and enable device location.'}
              </p>
            )}

            {locationError && (
              <p className="text-sm text-red-600">
                {locationError}
              </p>
            )}

            {currentLocation && (
              <p className="text-sm text-green-700">
                Station pin set from your device location. Accuracy: approximately{' '}
                {Math.round(locationAccuracy)} metres.
              </p>
            )}
          </div>
        </>
      )}

      {/* Map style buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-700">
          Map view
        </span>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMapStyle('satellite')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              mapStyle === 'satellite'
                ? 'bg-blue-600 text-white'
                : 'border border-slate-300 text-slate-700'
            }`}
          >
            Satellite
          </button>

          <button
            type="button"
            onClick={() => setMapStyle('street')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              mapStyle === 'street'
                ? 'bg-blue-600 text-white'
                : 'border border-slate-300 text-slate-700'
            }`}
          >
            Street
          </button>
        </div>
      </div>

      {/* Map display */}
      <div
        className="overflow-hidden rounded-2xl border border-slate-200"
        style={{ height }}
      >
        <MapContainer
          center={position}
          zoom={validCoordinates ? 16 : 9}
          scrollWheelZoom
          className="h-full w-full"
        >

          {/* Base map */}
          {mapStyle === 'satellite' ? (
            <TileLayer
              attribution='Imagery &copy; <a href="https://www.esri.com/">Esri</a>'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          ) : (
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          )}

          {/* Roads, highways and transportation labels */}
          <TileLayer
            attribution='Transportation &copy; <a href="https://www.esri.com/">Esri</a>'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
            opacity={1}
            zIndex={10}
          />

          {/* Geographic labels on satellite view */}
          {mapStyle === 'satellite' && (
            <TileLayer
              attribution="Labels © Esri"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
              opacity={0.9}
              zIndex={11}
            />
          )}

          {/* Map movement controller */}
          <MapViewUpdater
            position={position}
            focusPosition={focusPosition}
          />

          {/* Station marker */}
          <LocationPicker
            position={position}
            onChange={updateLocation}
            editable={editable}
          />

          {/* Station radius */}
          <Circle
            center={position}
            radius={safeRadius}
            pathOptions={{
              color: '#2750e6',
              fillColor: '#3a67f5',
              fillOpacity: 0.15,
            }}
          />

          {/* Operator/admin current location */}
          {currentLocation && (
            <>
              <Circle
                center={currentLocation}
                radius={locationAccuracy || 20}
                pathOptions={{
                  color: '#2563eb',
                  fillColor: '#3b82f6',
                  fillOpacity: 0.12,
                  weight: 1,
                }}
              />

              <CircleMarker
                center={currentLocation}
                radius={9}
                pathOptions={{
                  color: '#ffffff',
                  weight: 3,
                  fillColor: '#2563eb',
                  fillOpacity: 1,
                }}
              />
            </>
          )}

        </MapContainer>
      </div>

      {/* Station coordinates */}
      <div className="flex flex-wrap gap-4 text-sm text-slate-600">
        <span>
          <strong>Latitude:</strong> {position[0].toFixed(6)}
        </span>

        <span>
          <strong>Longitude:</strong> {position[1].toFixed(6)}
        </span>

        <span>
          <strong>Radius:</strong> {safeRadius} m
        </span>
      </div>

      <p className="text-xs text-slate-500">
        Satellite imagery and map labels © Esri. Street maps ©
        OpenStreetMap contributors. Search powered by Photon and
        OpenStreetMap Nominatim.
      </p>

    </div>
  )
}