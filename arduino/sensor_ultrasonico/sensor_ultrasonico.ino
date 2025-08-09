const int trigPin = 9; 
const int echoPin = 10; 

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  Serial.begin(9600);
}

void loop() {
  // Limpiar el pin trigger
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  
  // Enviar pulso ultrasónico
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  // Medir el tiempo de respuesta
  long duration = pulseIn(echoPin, HIGH);

  // Calcular distancia en centímetros
  float distance = duration * 0.034 / 2; 
  
  // Enviar solo el valor numérico para facilitar el parsing en Python
  Serial.println(distance);

  delay(500);
} 