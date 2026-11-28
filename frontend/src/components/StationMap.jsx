import { useEffect, useMemo, useState } from 'react'
import {
  APIProvider,
  Circle,
  Map,
  Marker,
  useMap,
} from '@vis.gl/react-google-maps'
import LeafletStationMap from './StationMap.leaflet-backup'

const GAMBIA_CENTER = [13.4549, -16.5790]
const MAX_STATION_LOCATION_ACCURACY_METERS = 100
const GPS_FIX_TIMEOUT_MS = 30000

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY

// Convert an array [latitude, longitude] into Google's coordinate format.
function toGooglePosition(position) {
  return {
    lat: position[0],
    lng: position[1],
  }
}

// Move the map when a station or search result is selected.
// Move the map when a station or search result is selected.
function MapViewUpdater({ position, focusPosition, initialZoom }) {
  const map = useMap()

  const positionLat = position[0]
  const positionLng = position[1]
  const focusLat = focusPosition?.[0]
  const focusLng = focusPosition?.[1]
  const hasFocus = Boolean(focusPosition)

  useEffect(() => {
    if (!map) return

    const targetPosition = hasFocus
      ? { lat: focusLat, lng: focusLng }
      : { lat: positionLat, lng: positionLng }

    map.panTo(targetPosition)
    map.setZoom(hasFocus ? 16 : initialZoom)
  }, [
    map,
    positionLat,
    positionLng,
    focusLat,
    focusLng,
    hasFocus,
    initialZoom,
  ])

  return null
}

function GoogleStationMap({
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

  // Handle clicks on the Google Map
  function handleMapClick(event) {
    if (!editable) return

    const clickedLocation = event.detail.latLng

    if (!clickedLocation) return

    updateLocation([
      clickedLocation.lat,
      clickedLocation.lng,
    ])
  }

  // Handle dragging the station marker
  function handleMarkerDragEnd(event) {
    const location = event.latLng

    if (!location) return

    updateLocation([
      location.lat(),
      location.lng(),
    ])
  }

  // Use the device's best current fix; reject network-level estimates that cannot place a station.
  function findMyLocation() {
    setLocationError('')

    if (!navigator.geolocation) {
      setLocationError(
        'Your browser does not support location services.'
      )
      return
    }

    setLocating(true)
    setCurrentLocation(null)
    setLocationAccuracy(null)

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

        setCurrentLocation(userPosition)
        setLocationAccuracy(bestLocation.coords.accuracy)
        updateLocation(userPosition)
        setFocusPosition(userPosition)
      } else {
        setLocationError(errorMessage || (bestLocation
          ? `Your browser/device only provided an approximate location (about ${Math.round(bestLocation.coords.accuracy)} metres accuracy); the map cannot make this reading more precise. Allow precise location for this site, turn on device GPS, and try outdoors using a GPS-capable phone. Otherwise, search for the village, such as Faraba, and place the pin manually.`
          : 'No GPS reading was received. Allow precise location for this site, turn on device GPS, and try outdoors using a GPS-capable phone. You can also search for the village and place the pin manually.'))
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

          if (bestLocation.coords.accuracy <= MAX_STATION_LOCATION_ACCURACY_METERS) finish()
        },
        (error) => {
          if (error.code === 1) {
            finish('Location permission was denied. Please allow location access in your browser.')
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

  const mapCenter = toGooglePosition(position)

  const currentGoogleLocation = currentLocation
    ? toGooglePosition(currentLocation)
    : null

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
              placeholder="Search Faraba or another village..."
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
                ? 'Waiting for a precise GPS fix...'
                : '📍 Use my location for station'}
            </button>

            {locationError && (
              <p className="text-sm text-red-600">
                {locationError}
              </p>
            )}

            {currentLocation && (
              <p className="text-sm text-green-700">
                Station coordinates set from your device location. Reported accuracy: approximately{' '}
                {Math.round(locationAccuracy)} metres. Adjust the marker if needed.
              </p>
            )}

            {locating && locationAccuracy !== null && (
              <p className="text-sm text-slate-600" aria-live="polite">
                Best location accuracy so far: approximately {Math.round(locationAccuracy)} metres. The pin will update only when accuracy reaches {MAX_STATION_LOCATION_ACCURACY_METERS} metres or better.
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

      {/* Google Maps display */}
      <div
        className="overflow-hidden rounded-2xl border border-slate-200"
        style={{ height }}
      >
        {GOOGLE_MAPS_API_KEY ? (
          <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
            <Map
              defaultCenter={mapCenter}
              defaultZoom={validCoordinates ? 16 : 9}
              mapTypeId={
                mapStyle === 'satellite'
                  ? 'hybrid'
                  : 'roadmap'
              }
              gestureHandling="greedy"
              scrollwheel={true}
              disableDefaultUI={false}
              style={{
                width: '100%',
                height: '100%',
              }}
              onClick={handleMapClick}
            >
              <MapViewUpdater
                position={position}
                focusPosition={focusPosition}
                initialZoom={validCoordinates ? 16 : 9}
              />

              {/* Station marker */}
              <Marker
                position={mapCenter}
                draggable={editable}
                onDragEnd={handleMarkerDragEnd}
                title="Station location"
              />

              {/* Station radius */}
              <Circle
                center={mapCenter}
                radius={safeRadius}
                strokeColor="#2750e6"
                strokeOpacity={0.8}
                strokeWeight={2}
                fillColor="#3a67f5"
                fillOpacity={0.15}
              />

              {/* Operator/admin current location */}
              {currentGoogleLocation && (
                <>
                  <Circle
                    center={currentGoogleLocation}
                    radius={locationAccuracy || 20}
                    strokeColor="#2563eb"
                    strokeOpacity={0.8}
                    strokeWeight={1}
                    fillColor="#3b82f6"
                    fillOpacity={0.12}
                  />

                  <Marker
                    position={currentGoogleLocation}
                    title="Your current location"
                  />
                </>
              )}
            </Map>
          </APIProvider>
        ) : (
          <div className="flex h-full items-center justify-center bg-slate-100 p-6 text-center">
            <p className="text-sm text-red-600">
              Google Maps API key is missing. Please check your
              frontend .env file.
            </p>
          </div>
        )}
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
        Maps © Google. Place search powered by Photon and
        OpenStreetMap Nominatim.
      </p>

    </div>
  )
}

export default function StationMap(props) {
  if (!GOOGLE_MAPS_API_KEY) {
    return <LeafletStationMap {...props} />
  }

  return <GoogleStationMap {...props} />
}
