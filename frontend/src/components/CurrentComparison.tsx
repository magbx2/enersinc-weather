import { Alert, Button, Card, Col, Empty, Row, Skeleton, Statistic, Tag, Typography } from "antd";

import type { CitySnapshot, DashboardData } from "../types/weather";
import { formatAge, formatTimestamp, signed } from "../lib/time";

export interface CurrentComparisonProps {
  data?: DashboardData;
  isLoading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}

function freshnessTag(city: CitySnapshot) {
  if (city.freshness === "unavailable") return <Tag color="default">No disponible</Tag>;
  if (city.freshness === "stale") {
    // A provider failure is an outage; plain age staleness is just the gap
    // between job cycles and resolves itself on the next refresh.
    if (city.reason) return <Tag color="orange">Sin señal en vivo</Tag>;
    return <Tag color="blue">Reportado {formatAge(city.age_seconds)}</Tag>;
  }
  return city.source === "live" ? <Tag color="green">En vivo</Tag> : <Tag color="blue">Actual</Tag>;
}

function CityPanel({ city }: { city: CitySnapshot }) {
  return (
    <Card
      title={
        <span>
          {city.city} {freshnessTag(city)}
        </span>
      }
      style={{ height: "100%" }}
    >
      {city.current ? (
        <>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={8}>
              <Statistic
                title="Temperatura"
                value={city.current.temperature}
                precision={1}
                suffix="°C"
              />
            </Col>
            <Col xs={24} sm={8}>
              <Statistic title="Humedad" value={city.current.humidity} suffix="%" />
            </Col>
            <Col xs={24} sm={8}>
              <Statistic
                title="Velocidad del viento"
                value={city.current.wind_speed}
                precision={1}
                suffix="m/s"
              />
            </Col>
          </Row>
          <Typography.Paragraph style={{ marginTop: 16, marginBottom: 0 }}>
            Medido por la estación {formatTimestamp(city.observed_at)} (
            {formatAge(city.age_seconds)})
          </Typography.Paragraph>
          {city.freshness === "stale" && !city.reason ? (
            <Typography.Text type="secondary">
              Cada estación reporta nuevas mediciones cada 10 minutos aproximadamente.
            </Typography.Text>
          ) : null}
        </>
      ) : (
        <Alert
          type="warning"
          showIcon
          message="Aún no hay observaciones almacenadas para esta ciudad."
          description={
            city.reason
              ? `La fuente en vivo no está disponible (${city.reason}).`
              : "Los valores aparecerán tras la próxima actualización correcta."
          }
        />
      )}
    </Card>
  );
}

export function CurrentComparison({ data, isLoading, error, onRetry }: CurrentComparisonProps) {
  if (isLoading && !data) {
    return (
      <div aria-label="Cargando comparación" role="status">
        <Skeleton active paragraph={{ rows: 6 }} />
      </div>
    );
  }

  if (error) {
    return (
      <Alert
        type="error"
        showIcon
        message="No se pudo cargar la comparación."
        description={error.message}
        action={
          onRetry ? (
            <Button size="small" onClick={onRetry}>
              Reintentar
            </Button>
          ) : undefined
        }
      />
    );
  }

  if (!data || data.cities.length !== 2) {
    return <Empty description="Elige dos ciudades para comparar su tiempo." />;
  }

  const [first, second] = data.cities;
  // Only an actual provider failure deserves a warning banner. A reading that
  // is merely older than the freshness window will be replaced by the next
  // automatic refresh, so alarming copy there reads as "never updates".
  const failed = data.cities.filter(
    (city) => city.current !== null && city.freshness === "stale" && city.reason,
  );

  return (
    <section aria-label="Comparación actual">
      {failed.length > 0 ? (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message={`Sin señal en vivo de ${failed.map((city) => city.city).join(", ")}`}
          description="El proveedor en vivo no está disponible ahora. Se muestran las últimas observaciones almacenadas y la actualización automática sigue reintentando cada minuto."
        />
      ) : null}
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <CityPanel city={first} />
        </Col>
        <Col xs={24} md={12}>
          <CityPanel city={second} />
        </Col>
      </Row>
      <Card
        size="small"
        title={`Diferencia (${first.city} − ${second.city})`}
        style={{ marginTop: 16 }}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={8}>
            <Statistic
              title="Diferencia de temperatura"
              value={signed(data.comparison.temperature_delta)}
              suffix="°C"
            />
          </Col>
          <Col xs={24} sm={8}>
            <Statistic
              title="Diferencia de humedad"
              value={signed(data.comparison.humidity_delta, 0)}
              suffix="pp"
            />
          </Col>
          <Col xs={24} sm={8}>
            <Statistic
              title="Diferencia de viento"
              value={signed(data.comparison.wind_speed_delta)}
              suffix="m/s"
            />
          </Col>
        </Row>
        {data.comparison.warmer_city ? (
          <Typography.Paragraph style={{ marginTop: 12, marginBottom: 0 }}>
            Ciudad más cálida: <strong>{data.comparison.warmer_city}</strong>
          </Typography.Paragraph>
        ) : null}
      </Card>
    </section>
  );
}
